import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import SignOutLink from '@/components/auth/SignOutLink';
import SubscribeLockedActions from '@/components/subscribe/SubscribeLockedActions';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import { createSubscriptionCheckoutUrl } from '@/lib/lemonsqueezyCheckout';
import {
	accessBlockReasonLabel,
	getAccessBlockReason,
	type AccessBlockReason,
} from '@/lib/subscription';
import {
	FREE_TIER_FEATURES,
	isPremiumFeatureKey,
	PREMIUM_TIER_FEATURES,
	premiumFeatureLabel,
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

function lockedCopy(
	reason: AccessBlockReason,
	feature: PremiumFeatureKey | null,
): {
	title: string;
	body: string;
} {
	const featureName = feature ? premiumFeatureLabel(feature) : null;

	if (featureName) {
		switch (reason) {
			case 'trial_expired':
				return {
					title: `Upgrade to use ${featureName}`,
					body: `Your trial has ended. Subscribe to unlock ${featureName} and all premium features.`,
				};
			case 'payment_required':
				return {
					title: `Upgrade to use ${featureName}`,
					body: `Update your payment method to restore access to ${featureName} and other premium features.`,
				};
			case 'subscription_ended':
				return {
					title: `Upgrade to use ${featureName}`,
					body: `Your subscription has ended. Resubscribe to open ${featureName} again.`,
				};
			case 'no_subscription':
			default:
				return {
					title: `Upgrade to use ${featureName}`,
					body: `${featureName} is a premium feature. Start your free trial to unlock routines, daily challenges, performance insights, and notes — tasks, projects, and reminders stay free.`,
				};
		}
	}

	switch (reason) {
		case 'trial_expired':
			return {
				title: 'Your free trial has ended',
				body: 'Your 7-day trial is over. Add a payment method in Lemon Squeezy to keep using premium features, or start a new subscription.',
			};
		case 'payment_required':
			return {
				title: 'Update your payment method',
				body: 'We could not process your last payment. Update your billing details in Lemon Squeezy to restore premium access immediately.',
			};
		case 'subscription_ended':
			return {
				title: 'Your subscription has ended',
				body: 'Your paid period has expired. Subscribe again to unlock premium features.',
			};
		case 'no_subscription':
		default:
			return {
				title: 'Unlock premium features',
				body: 'Create a free account for tasks, projects, and reminders. Upgrade when you need routines, daily challenges, performance, or notes.',
			};
	}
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

	const checkoutUrl = await createSubscriptionCheckoutUrl({
		userId: user.id,
		email: user.email,
	});

	const copy = lockedCopy(reason, feature);

	return (
		<div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-center px-6 py-12">
			<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
				{accessBlockReasonLabel(reason)}
			</p>
			<h1 className="mt-2 text-2xl font-semibold tracking-tight">{copy.title}</h1>
			<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
				{copy.body}
			</p>

			{reason === 'no_subscription' ? (
				<ul className="mt-6 space-y-2 text-sm text-muted-foreground">
					<li>
						• <span className="text-foreground/90">Free:</span>{' '}
						{FREE_TIER_FEATURES.join(', ')}
					</li>
					<li>
						• <span className="text-foreground/90">Premium:</span>{' '}
						{PREMIUM_TIER_FEATURES.join(', ')}
					</li>
					<li>• 7-day free trial for premium — cancel anytime</li>
				</ul>
			) : null}

			<p className="mt-6 text-center text-sm text-muted-foreground">
				<Link href="/" className="underline underline-offset-2">
					Continue with free features
				</Link>
			</p>

			<SubscribeLockedActions reason={reason} checkoutUrl={checkoutUrl} />

			<p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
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

			<p className="mt-4 text-center text-xs text-muted-foreground">
				<SignOutLink className="underline underline-offset-2">
					Sign out
				</SignOutLink>
			</p>
		</div>
	);
}
