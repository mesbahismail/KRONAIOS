import 'server-only';

import { cancelSubscription } from '@lemonsqueezy/lemonsqueezy.js';
import { createAdminClient } from '@/utils/supabase/admin';
import { ensureLemonSqueezySdk } from '@/lib/lemonsqueezyServer';
import { resolveUserIdByEmail } from '@/lib/subscriptionUserResolve';

/** Public tables keyed by user_id (or profiles.id). */
const USER_ID_TABLES = [
	'personal',
	'projects',
	'tasks',
	'notes',
	'reminders',
	'sessions',
	'work',
	'routine',
	'routine_schedule',
	'user_subscriptions',
	'daily_challenges',
	'feedback',
	'finances',
	'invoices',
	'events',
	'email_events',
	'email_preferences',
	'email_sequence_enrollments',
	'ai_usage_months',
	'ai_chat_conversations',
	'purchase_events',
	'signup_admin_notifications',
] as const;

async function cancelLemonSubscriptionForUser(
	admin: ReturnType<typeof createAdminClient>,
	userId: string,
): Promise<void> {
	const { data: sub } = await admin
		.from('user_subscriptions')
		.select('lemon_subscription_id')
		.eq('user_id', userId)
		.maybeSingle();

	const lemonId = sub?.lemon_subscription_id?.trim();
	if (!lemonId) return;

	if (!ensureLemonSqueezySdk()) {
		console.warn(
			'[deleteUserAccount] Lemon API not configured — cannot cancel subscription',
			lemonId,
		);
		return;
	}

	try {
		const { error } = await cancelSubscription(lemonId);
		if (error) {
			console.warn(
				'[deleteUserAccount] Lemon cancel failed:',
				error.message ?? error,
				lemonId,
			);
		}
	} catch (err) {
		console.warn('[deleteUserAccount] Lemon cancel error:', err);
	}
}

async function purgeUserData(
	admin: ReturnType<typeof createAdminClient>,
	userId: string,
): Promise<void> {
	const { error: profileError } = await admin
		.from('profiles')
		.delete()
		.eq('id', userId);
	if (profileError) {
		console.warn('[deleteUserAccount] profiles cleanup:', profileError.message);
	}

	for (const table of USER_ID_TABLES) {
		const { error } = await admin.from(table).delete().eq('user_id', userId);
		if (error) {
			if (
				error.message.includes('schema cache') ||
				error.code === '42P01' ||
				error.code === 'PGRST205'
			) {
				continue;
			}
			console.warn(`[deleteUserAccount] ${table} cleanup:`, error.message);
		}
	}
}

/** Permanently delete a Krona auth user; cancels Lemon, clears app rows, then auth.users. */
export async function deleteUserAccountById(
	userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
	const id = userId.trim();
	if (!id) return { ok: false, error: 'Missing user id.' };

	try {
		const admin = createAdminClient();
		await cancelLemonSubscriptionForUser(admin, id);
		await purgeUserData(admin, id);

		const { error } = await admin.auth.admin.deleteUser(id);
		if (error) {
			console.error('[deleteUserAccount] auth delete failed:', error.message);
			return { ok: false, error: error.message || 'Could not delete account.' };
		}
		return { ok: true };
	} catch (err) {
		console.error('[deleteUserAccount]', err);
		return {
			ok: false,
			error: err instanceof Error ? err.message : 'Could not delete account.',
		};
	}
}

/** Resolve email → user id, then delete. */
export async function deleteUserAccountByEmail(
	email: string,
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
	const admin = createAdminClient();
	const userId = await resolveUserIdByEmail(admin, email);
	if (!userId) {
		return {
			ok: false,
			error: `No account found for ${email.trim().toLowerCase()}.`,
		};
	}
	const result = await deleteUserAccountById(userId);
	if (!result.ok) return result;
	return { ok: true, userId };
}
