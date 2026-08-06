import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import { sendTransactionalEmail } from '@/lib/email/send';
import { renderEmailTemplate } from '@/lib/email/templates';
import {
	buildPreferencesUrl,
	buildUnsubscribeUrl,
} from '@/lib/email/unsubscribe';

async function resolveUserEmail(userId: string): Promise<string | null> {
	const admin = createAdminClient();
	const { data, error } = await admin.auth.admin.getUserById(userId);
	if (error || !data.user) return null;
	return data.user.email?.trim() || null;
}

async function getUserFirstName(userId: string): Promise<string> {
	const admin = createAdminClient();
	const { data } = await admin.auth.admin.getUserById(userId);
	const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
	const first =
		String(meta.first_name ?? '').trim() ||
		String(meta.full_name ?? meta.name ?? '')
			.trim()
			.split(/\s+/)[0] ||
		'';
	return first || 'there';
}

async function alreadySentWelcome(userId: string): Promise<boolean> {
	try {
		const admin = createAdminClient();
		const { data, error } = await admin
			.from('email_events')
			.select('id')
			.eq('user_id', userId)
			.eq('email_key', 'onboarding.welcome')
			.eq('event_type', 'sent')
			.limit(1);
		if (error) return false;
		return Boolean(data?.length);
	} catch {
		return false;
	}
}

/**
 * Send the day-0 welcome email immediately via Resend.
 * Does not require email_lifecycle tables or Resend Automations.
 */
export async function sendNewUserWelcomeEmail(
	userId: string,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
	if (!userId) return { ok: false, error: 'missing_user' };

	if (await alreadySentWelcome(userId)) {
		return { ok: true, id: 'already_sent' };
	}

	const email = await resolveUserEmail(userId);
	if (!email) return { ok: false, error: 'missing_email' };

	const firstName = await getUserFirstName(userId);
	const rendered = renderEmailTemplate('onboarding.welcome', {
		firstName,
		userId,
	});

	const headers: Record<string, string> = {};
	const unsub = buildUnsubscribeUrl(userId);
	if (unsub) {
		headers['List-Unsubscribe'] = `<${unsub}>`;
		headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
	}
	const prefs = buildPreferencesUrl(userId);

	return sendTransactionalEmail({
		to: email,
		subject: rendered.subject,
		react: rendered.react,
		userId,
		emailKey: 'onboarding.welcome',
		sequenceKey: 'new_user_onboarding',
		tags: [
			{ name: 'sequence', value: 'new_user_onboarding' },
			{ name: 'email_key', value: 'onboarding_welcome' },
		],
		headers: Object.keys(headers).length ? headers : undefined,
		metadata: {
			source: 'direct_welcome',
			preferencesUrl: prefs ?? null,
		},
	});
}
