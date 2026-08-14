import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import { userHasAppAccess } from '@/lib/access';
import { normalizeUserRole } from '@/lib/userRole';
import { sendTransactionalEmail } from '@/lib/email/send';
import { renderEmailTemplate } from '@/lib/email/templates';
import { getAppBaseUrl } from '@/lib/email/config';

const LOOKBACK_MS = 24 * 60 * 60 * 1000;

type DueReminderRow = {
	id: string;
	user_id: string;
	name: string;
	type: string;
	due_date: string;
	email_notified_at: string | null;
};

async function resolveUserEmail(userId: string): Promise<string | null> {
	const admin = createAdminClient();
	const { data, error } = await admin.auth.admin.getUserById(userId);
	if (error || !data.user) return null;
	return data.user.email?.trim() || null;
}

async function getUserFirstName(userId: string): Promise<string> {
	const admin = createAdminClient();
	const [{ data: personal }, { data: authData }] = await Promise.all([
		admin.from('personal').select('first_name').eq('user_id', userId).maybeSingle(),
		admin.auth.admin.getUserById(userId),
	]);
	const fromPersonal = String(personal?.first_name ?? '').trim();
	if (fromPersonal) return fromPersonal;
	const meta = (authData.user?.user_metadata ?? {}) as Record<string, unknown>;
	const first =
		String(meta.first_name ?? '').trim() ||
		String(meta.full_name ?? meta.name ?? '')
			.trim()
			.split(/\s+/)[0] ||
		'';
	return first || 'there';
}

function formatDueLabel(dueIso: string): string {
	const due = new Date(dueIso);
	if (!Number.isFinite(due.getTime())) return 'now';
	try {
		return new Intl.DateTimeFormat('en', {
			dateStyle: 'medium',
			timeStyle: 'short',
		}).format(due);
	} catch {
		return due.toISOString();
	}
}

async function userIsPro(userId: string): Promise<boolean> {
	const admin = createAdminClient();
	const { data: sub } = await admin
		.from('user_subscriptions')
		.select('status,trial_ends_at,current_period_end,ends_at')
		.eq('user_id', userId)
		.maybeSingle();
	const { data: profile } = await admin
		.from('profiles')
		.select('role')
		.eq('id', userId)
		.maybeSingle();
	const { data: authData } = await admin.auth.admin.getUserById(userId);
	return userHasAppAccess({
		role: normalizeUserRole(profile?.role),
		email: authData.user?.email ?? null,
		subscription: sub,
	});
}

/**
 * Send due reminder emails for Pro users who opted in (`email_notify`).
 * Idempotent per due_date via `email_notified_at`.
 */
export async function processDueReminderEmails(limit = 50): Promise<{
	checked: number;
	sent: number;
	skipped: number;
	failed: number;
}> {
	const admin = createAdminClient();
	const now = Date.now();
	const lookbackIso = new Date(now - LOOKBACK_MS).toISOString();
	const nowIso = new Date(now).toISOString();

	const { data, error } = await admin
		.from('reminders')
		.select('id, user_id, name, type, due_date, email_notified_at')
		.eq('email_notify', true)
		.not('due_date', 'is', null)
		.lte('due_date', nowIso)
		.gte('due_date', lookbackIso)
		.order('due_date', { ascending: true })
		.limit(Math.max(1, Math.min(limit, 200)));

	if (error) {
		console.error('[reminder-emails] query failed:', error.message);
		return { checked: 0, sent: 0, skipped: 0, failed: 0 };
	}

	const rows = (data ?? []) as DueReminderRow[];
	let sent = 0;
	let skipped = 0;
	let failed = 0;

	const proCache = new Map<string, boolean>();

	for (const row of rows) {
		const dueMs = Date.parse(row.due_date);
		const notifiedMs = row.email_notified_at
			? Date.parse(row.email_notified_at)
			: NaN;
		if (
			Number.isFinite(notifiedMs) &&
			Number.isFinite(dueMs) &&
			notifiedMs >= dueMs
		) {
			skipped += 1;
			continue;
		}

		let isPro = proCache.get(row.user_id);
		if (isPro === undefined) {
			isPro = await userIsPro(row.user_id);
			proCache.set(row.user_id, isPro);
		}
		if (!isPro) {
			skipped += 1;
			continue;
		}

		const email = await resolveUserEmail(row.user_id);
		if (!email) {
			skipped += 1;
			continue;
		}

		const firstName = await getUserFirstName(row.user_id);
		const dueLabel = formatDueLabel(row.due_date);
		const base = getAppBaseUrl();
		const rendered = renderEmailTemplate('reminders.due', {
			firstName,
			userId: row.user_id,
			ctaUrl: `${base}/reminders`,
			reminder: {
				name: row.name || 'Your reminder',
				type: row.type || 'Personal',
				dueLabel,
			},
		});

		const result = await sendTransactionalEmail({
			to: email,
			subject: rendered.subject,
			react: rendered.react,
			userId: row.user_id,
			emailKey: 'reminders.due',
			tags: [
				{ name: 'category', value: 'reminder_due' },
				{ name: 'reminder_id', value: row.id.slice(0, 48) },
			],
			metadata: {
				reminder_id: row.id,
				due_date: row.due_date,
			},
		});

		if (!result.ok) {
			failed += 1;
			continue;
		}

		const { error: updateError } = await admin
			.from('reminders')
			.update({ email_notified_at: nowIso })
			.eq('id', row.id)
			.eq('user_id', row.user_id);

		if (updateError) {
			console.error(
				'[reminder-emails] mark notified failed:',
				updateError.message,
			);
		}
		sent += 1;
	}

	return { checked: rows.length, sent, skipped, failed };
}
