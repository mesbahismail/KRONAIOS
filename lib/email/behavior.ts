import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import { hasAppAccess, type SubscriptionAccessFields } from '@/lib/subscription';

export async function getUserFirstName(userId: string): Promise<string> {
	const admin = createAdminClient();
	const { data } = await admin
		.from('personal')
		.select('first_name')
		.eq('user_id', userId)
		.maybeSingle();
	const name = data?.first_name?.trim();
	return name || 'there';
}

export async function userHasProject(userId: string): Promise<boolean> {
	const admin = createAdminClient();
	const { count, error } = await admin
		.from('projects')
		.select('id', { count: 'exact', head: true })
		.eq('user_id', userId)
		.limit(1);
	if (error) {
		console.warn('[email.behavior] projects check failed:', error.message);
		return false;
	}
	return (count ?? 0) > 0;
}

export async function userHasFocusSession(userId: string): Promise<boolean> {
	const admin = createAdminClient();
	const { count, error } = await admin
		.from('sessions')
		.select('id', { count: 'exact', head: true })
		.eq('user_id', userId)
		.eq('session_kind', 'work')
		.limit(1);
	if (error) {
		console.warn('[email.behavior] sessions check failed:', error.message);
		return false;
	}
	return (count ?? 0) > 0;
}

export async function userIsPro(userId: string): Promise<boolean> {
	const admin = createAdminClient();
	const { data } = await admin
		.from('user_subscriptions')
		.select('status,trial_ends_at,current_period_end,ends_at')
		.eq('user_id', userId)
		.maybeSingle();
	return hasAppAccess((data as SubscriptionAccessFields | null) ?? null);
}

export async function recentlyReceivedMarketing(
	userId: string,
	withinHours: number,
): Promise<boolean> {
	if (withinHours <= 0) return false;
	const admin = createAdminClient();
	const since = new Date(Date.now() - withinHours * 60 * 60_000).toISOString();
	const { count, error } = await admin
		.from('email_events')
		.select('id', { count: 'exact', head: true })
		.eq('user_id', userId)
		.eq('event_type', 'sent')
		.gte('occurred_at', since)
		.or(
			'email_key.like.onboarding.%,email_key.like.conversion.%,email_key.like.pro.%,email_key.like.release.%',
		)
		.limit(1);
	if (error) {
		console.warn('[email.behavior] recent marketing check failed:', error.message);
		return false;
	}
	return (count ?? 0) > 0;
}
