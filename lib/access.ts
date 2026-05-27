import type { SupabaseClient } from '@supabase/supabase-js';
import { hasAppAccess, type SubscriptionAccessFields } from '@/lib/subscription';
import { normalizeUserRole, type UserRole } from '@/lib/userRole';

export type UserAccessContext = {
	role: UserRole;
	subscription: SubscriptionAccessFields | null;
};

const SUBSCRIPTION_COLUMNS =
	'status,trial_ends_at,current_period_end,ends_at' as const;

/** Load role (profiles) and subscription for server-side access checks. */
export async function fetchUserAccessContext(
	supabase: SupabaseClient,
	userId: string,
): Promise<UserAccessContext> {
	const [profileResult, subscriptionResult] = await Promise.all([
		supabase.from('profiles').select('role').eq('id', userId).maybeSingle(),
		supabase
			.from('user_subscriptions')
			.select(SUBSCRIPTION_COLUMNS)
			.eq('user_id', userId)
			.maybeSingle(),
	]);

	return {
		role: normalizeUserRole(profileResult.data?.role),
		subscription: subscriptionResult.data ?? null,
	};
}

export function userHasAppAccess(ctx: UserAccessContext): boolean {
	return hasAppAccess(ctx.subscription, ctx.role);
}
