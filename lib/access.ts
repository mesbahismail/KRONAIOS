import type { SupabaseClient } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';
import {
	isAdminEmail,
	resolveEffectiveRole,
	syncAdminRoleToDatabase,
	userIsAdmin,
} from '@/lib/admin';
import { hasAppAccess, type SubscriptionAccessFields } from '@/lib/subscription';
import { normalizeUserRole, type UserRole } from '@/lib/userRole';

export type UserAccessContext = {
	role: UserRole;
	email: string | null;
	subscription: SubscriptionAccessFields | null;
};

const SUBSCRIPTION_COLUMNS =
	'status,trial_ends_at,current_period_end,ends_at' as const;

type FetchAccessOptions = {
	email?: string | null;
	/** When true, sync DB role if it disagrees with the admin email allowlist. */
	syncAdminRole?: boolean;
};

/** Load role (profiles) and subscription for server-side access checks. */
export async function fetchUserAccessContext(
	supabase: SupabaseClient,
	userId: string,
	options: FetchAccessOptions = {},
): Promise<UserAccessContext> {
	const email = options.email ?? null;

	const [profileResult, subscriptionResult] = await Promise.all([
		supabase.from('profiles').select('role').eq('id', userId).maybeSingle(),
		supabase
			.from('user_subscriptions')
			.select(SUBSCRIPTION_COLUMNS)
			.eq('user_id', userId)
			.maybeSingle(),
	]);

	const dbRole = normalizeUserRole(profileResult.data?.role);
	const role = resolveEffectiveRole(dbRole, email);

	// Only write when allowlist and DB role disagree (promote or demote).
	if (options.syncAdminRole && email) {
		const desiredRole: UserRole = isAdminEmail(email) ? 'admin' : 'user';
		if (dbRole !== desiredRole) {
			await syncAdminRoleToDatabase(userId, email);
		}
	}

	return {
		role,
		email,
		subscription: subscriptionResult.data ?? null,
	};
}

export async function fetchUserAccessContextForUser(
	supabase: SupabaseClient,
	user: Pick<User, 'id' | 'email'>,
): Promise<UserAccessContext> {
	return fetchUserAccessContext(supabase, user.id, {
		email: user.email,
		syncAdminRole: true,
	});
}

export function userHasAppAccess(ctx: UserAccessContext): boolean {
	if (userIsAdmin({ email: ctx.email, role: ctx.role })) return true;
	return hasAppAccess(ctx.subscription, ctx.role);
}
