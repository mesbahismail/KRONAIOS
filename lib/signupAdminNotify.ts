import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import {
	sendNewUserSignupEmail,
	type SendNewUserSignupEmailInput,
} from '@/lib/sendNewUserSignupEmail';

type QueueRow = {
	user_id: string;
	email: string | null;
	full_name: string | null;
	method: string | null;
	notified_at: string | null;
};

async function resolveSignupMethod(
	userId: string,
	hint?: SendNewUserSignupEmailInput['method'] | null,
): Promise<'email' | 'oauth'> {
	if (hint === 'email' || hint === 'oauth') return hint;
	try {
		const admin = createAdminClient();
		const { data } = await admin.auth.admin.getUserById(userId);
		const providers =
			data.user?.app_metadata?.providers ??
			(data.user?.app_metadata?.provider
				? [data.user.app_metadata.provider]
				: []);
		const list = Array.isArray(providers) ? providers.map(String) : [];
		if (list.some((p) => p !== 'email')) return 'oauth';
		const identities = data.user?.identities ?? [];
		if (identities.some((i) => i.provider && i.provider !== 'email')) {
			return 'oauth';
		}
	} catch {
		// fall through
	}
	return 'email';
}

async function enrichQueueRow(row: QueueRow): Promise<{
	email: string | null;
	name: string;
	method: 'email' | 'oauth';
}> {
	const admin = createAdminClient();
	let email = row.email?.trim() || null;
	let name = row.full_name?.trim() || '';

	if (!email || !name) {
		const { data } = await admin.auth.admin.getUserById(row.user_id);
		const user = data.user;
		if (!email) email = user?.email?.trim() || null;
		if (!name) {
			const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
			name =
				String(meta.full_name ?? meta.name ?? '').trim() ||
				[meta.first_name, meta.last_name]
					.map((part) => String(part ?? '').trim())
					.filter(Boolean)
					.join(' ') ||
				email ||
				'New user';
		}
	}

	const method = await resolveSignupMethod(
		row.user_id,
		row.method === 'email' || row.method === 'oauth' ? row.method : null,
	);

	return { email, name: name || 'New user', method };
}

/** Ensure a queue row exists for this user (no-op if lifecycle table is missing). */
export async function enqueueSignupAdminNotification(
	input: SendNewUserSignupEmailInput,
): Promise<void> {
	if (!input.userId) return;
	try {
		const admin = createAdminClient();
		const { error } = await admin.from('signup_admin_notifications').upsert(
			{
				user_id: input.userId,
				email: input.email?.trim() || null,
				full_name: input.name.trim() || null,
				method: input.method,
			},
			{ onConflict: 'user_id', ignoreDuplicates: true },
		);
		if (error) {
			// Table may not be migrated yet — app-side send still runs.
			console.warn('[signup-notify] enqueue skipped:', error.message);
		}
	} catch (err) {
		console.warn('[signup-notify] enqueue error:', err);
	}
}

async function markNotified(
	userId: string,
	errorMessage?: string | null,
): Promise<void> {
	try {
		const admin = createAdminClient();
		const patch = errorMessage
			? { last_error: errorMessage }
			: { notified_at: new Date().toISOString(), last_error: null };
		await admin
			.from('signup_admin_notifications')
			.update(patch)
			.eq('user_id', userId);
	} catch {
		// ignore
	}
}

/**
 * Send the admin alert for one user (idempotent via queue notified_at when table exists).
 */
export async function deliverSignupAdminNotification(
	input: SendNewUserSignupEmailInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
	if (!input.userId) return { ok: false, error: 'missing_user' };

	await enqueueSignupAdminNotification(input);

	try {
		const admin = createAdminClient();
		const { data: existing } = await admin
			.from('signup_admin_notifications')
			.select('user_id, notified_at')
			.eq('user_id', input.userId)
			.maybeSingle();
		if (existing?.notified_at) {
			return { ok: true };
		}
	} catch {
		// proceed without idempotency table
	}

	const result = await sendNewUserSignupEmail(input);
	if (result.ok) {
		await markNotified(input.userId);
	} else {
		await markNotified(input.userId, result.error);
	}
	return result;
}

/** Drain pending queue rows (cron / webhook backup). */
export async function processPendingSignupAdminNotifications(
	limit = 25,
): Promise<{ processed: number; sent: number; failed: number }> {
	const admin = createAdminClient();
	let rows: QueueRow[] = [];

	try {
		const { data, error } = await admin
			.from('signup_admin_notifications')
			.select('user_id, email, full_name, method, notified_at')
			.is('notified_at', null)
			.order('created_at', { ascending: true })
			.limit(limit);

		if (error) {
			console.warn('[signup-notify] list pending failed:', error.message);
			return { processed: 0, sent: 0, failed: 0 };
		}
		rows = (data ?? []) as QueueRow[];
	} catch (err) {
		console.warn('[signup-notify] list pending error:', err);
		return { processed: 0, sent: 0, failed: 0 };
	}

	let sent = 0;
	let failed = 0;

	for (const row of rows) {
		const enriched = await enrichQueueRow(row);
		const result = await sendNewUserSignupEmail({
			userId: row.user_id,
			email: enriched.email,
			name: enriched.name,
			method: enriched.method,
		});
		if (result.ok) {
			await markNotified(row.user_id);
			sent += 1;
		} else {
			await markNotified(row.user_id, result.error);
			failed += 1;
		}
	}

	return { processed: rows.length, sent, failed };
}
