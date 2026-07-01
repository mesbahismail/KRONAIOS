import type { SupabaseClient, User } from '@supabase/supabase-js';
import { fetchUserAccessContextForUser } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { subscriptionStatusLabel } from '@/lib/subscriptionDisplay';
import type { SubscriptionStatus } from '@/lib/subscription';

export type FeedbackUserContext = {
	userName: string;
	payingStatus: 'Paying' | 'Not paying';
	subscriptionStatus: string;
};

function nameFromUserMetadata(
	user: Pick<User, 'user_metadata'>,
): string | null {
	const meta = user.user_metadata as Record<string, unknown> | undefined;
	const full =
		(typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
		(typeof meta?.name === 'string' && meta.name.trim()) ||
		'';
	if (full) return full;

	const first =
		(typeof meta?.first_name === 'string' && meta.first_name.trim()) || '';
	const last =
		(typeof meta?.last_name === 'string' && meta.last_name.trim()) || '';
	const fromParts = `${first} ${last}`.trim();
	return fromParts || null;
}

export function resolveFeedbackUserName(
	profileFullName: string | null | undefined,
	user: Pick<User, 'email' | 'user_metadata'>,
): string {
	const fromProfile = profileFullName?.trim();
	if (fromProfile) return fromProfile;

	const fromMeta = nameFromUserMetadata(user);
	if (fromMeta) return fromMeta;

	const email = user.email?.trim();
	if (email) {
		const local = email.split('@')[0]?.trim();
		if (local) return local;
	}

	return 'Unknown user';
}

export function resolveFeedbackPaymentStatus(input: {
	isAdmin: boolean;
	status: SubscriptionStatus;
}): Pick<FeedbackUserContext, 'payingStatus' | 'subscriptionStatus'> {
	if (input.isAdmin) {
		return {
			payingStatus: 'Not paying',
			subscriptionStatus: 'Admin access',
		};
	}

	const subscriptionStatus = subscriptionStatusLabel(input.status);

	if (input.status === 'active') {
		return { payingStatus: 'Paying', subscriptionStatus };
	}

	return { payingStatus: 'Not paying', subscriptionStatus };
}

export async function fetchFeedbackUserContext(
	supabase: SupabaseClient,
	user: Pick<User, 'id' | 'email' | 'user_metadata'>,
): Promise<FeedbackUserContext> {
	const [access, profileResult] = await Promise.all([
		fetchUserAccessContextForUser(supabase, user),
		supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
	]);

	const userName = resolveFeedbackUserName(profileResult.data?.full_name, user);
	const isAdmin = userIsAdmin({ email: access.email, role: access.role });
	const status = (access.subscription?.status ?? 'inactive') as SubscriptionStatus;
	const payment = resolveFeedbackPaymentStatus({ isAdmin, status });

	return {
		userName,
		...payment,
	};
}
