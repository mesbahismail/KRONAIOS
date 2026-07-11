import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SignOutLink from '@/components/auth/SignOutLink';
import SubscribeLockedActions from '@/components/subscribe/SubscribeLockedActions';
import { hasBirthday } from '@/lib/profileBirthday';
import {
	getAccessBlockReason,
	type AccessBlockReason,
} from '@/lib/subscription';
import {
	isPremiumFeatureKey,
	type PremiumFeatureKey,
} from '@/lib/premiumFeatures';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { syncSubscriptionFromLemonSqueezy } from '@/lib/lemonsqueezySync';
import {
	applyAccessCacheCookie,
	PROFILE_COMPLETE_COOKIE,
	readProfileCompleteCookie,
} from '@/lib/middlewareAccessCache';
import { createClient } from '@/utils/supabase/server';

function pageCopy(): {
	title: string;
	body: string;
} {
	return {
		title: 'Upgrade to Pro',
		body: 'Unlock Krona Pro to access Notes, Routines, Daily Challenges, and Performance Insights.',
	};
}

export default async function SubscribePage({
	searchParams,
}: {
	searchParams: Promise<{ reason?: string; feature?: string }>;
}) {
	const params = await searchParams;
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/signin');
	}

	const access = await fetchUserAccessContextForUser(supabase, user);

	if (
		!userIsAdmin({ email: access.email, role: access.role }) &&
		!userHasAppAccess(access) &&
		user.email
	) {
		try {
			await syncSubscriptionFromLemonSqueezy(user.id, user.email);
		} catch (err) {
			console.error('[subscribe] sync failed:', err);
		}
	}

	const refreshedAccess = await fetchUserAccessContextForUser(supabase, user);

	if (
		userIsAdmin({ email: refreshedAccess.email, role: refreshedAccess.role }) ||
		userHasAppAccess(refreshedAccess)
	) {
		const cookieStore = await cookies();
		applyAccessCacheCookie(cookieStore, user.id, {
			hasAccess: true,
			isAdmin: userIsAdmin({
				email: refreshedAccess.email,
				role: refreshedAccess.role,
			}),
			profileComplete: readProfileCompleteCookie(
				cookieStore.get(PROFILE_COMPLETE_COOKIE)?.value,
				user.id,
			),
		});
		redirect('/');
	}

	const { data: personal } = await supabase
		.from('personal')
		.select('birthday')
		.eq('user_id', user.id)
		.maybeSingle();

	if (
		!hasBirthday(personal?.birthday, user.user_metadata as Record<string, unknown>)
	) {
		redirect('/complete-profile');
	}

	const computedReason = getAccessBlockReason(refreshedAccess.subscription);
	const reasonParam = params.reason as AccessBlockReason | undefined;
	const reason =
		reasonParam &&
		[
			'no_subscription',
			'trial_expired',
			'payment_required',
			'subscription_ended',
		].includes(reasonParam)
			? reasonParam
			: computedReason;

	const featureParam = params.feature;
	const feature =
		featureParam && isPremiumFeatureKey(featureParam) ? featureParam : null;
	void feature;

	const copy = pageCopy();

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col items-center px-1 pb-4 pt-2 text-center sm:px-2">
			<h1 className="text-3xl font-semibold tracking-tight text-[var(--km-text)] sm:text-4xl">
				{copy.title}
			</h1>
			<p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--km-text-muted)] sm:text-base">
				{copy.body}
			</p>

			<SubscribeLockedActions reason={reason} />

			<p className="mt-8 max-w-lg text-center text-xs leading-relaxed text-[var(--km-text-muted)]">
				Billing is securely handled by{' '}
				<a
					href="https://www.lemonsqueezy.com"
					target="_blank"
					rel="noopener noreferrer"
					className="underline underline-offset-2"
				>
					Lemon Squeezy
				</a>
				. By continuing you agree to our{' '}
				<Link href="/terms" className="underline underline-offset-2">
					Terms of Service
				</Link>
				,{' '}
				<Link href="/privacy" className="underline underline-offset-2">
					Privacy Policy
				</Link>
				, and{' '}
				<Link href="/refund" className="underline underline-offset-2">
					Refund Policy
				</Link>
				.
			</p>

			<p className="mt-4 text-center text-xs text-[var(--km-text-muted)]">
				<SignOutLink className="underline underline-offset-2">
					Sign out
				</SignOutLink>
			</p>
		</div>
	);
}
