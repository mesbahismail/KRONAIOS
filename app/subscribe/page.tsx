import Link from 'next/link';
import { redirect } from 'next/navigation';
import SignOutLink from '@/components/auth/SignOutLink';
import SubscribeLockedActions from '@/components/subscribe/SubscribeLockedActions';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import { getAppOrigin } from '@/lib/lemonsqueezyConfig';
import {
	accessBlockReasonLabel,
	buildCheckoutUrl,
	getAccessBlockReason,
	type AccessBlockReason,
} from '@/lib/subscription';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { createClient } from '@/utils/supabase/server';

function lockedCopy(reason: AccessBlockReason): {
	title: string;
	body: string;
} {
	switch (reason) {
		case 'trial_expired':
			return {
				title: 'Your free trial has ended',
				body: 'Your 7-day trial is over. Add a payment method in Lemon Squeezy to keep using Krona, or start a new subscription.',
			};
		case 'payment_required':
			return {
				title: 'Update your payment method',
				body: 'We could not process your last payment. Update your billing details in Lemon Squeezy to restore access immediately.',
			};
		case 'subscription_ended':
			return {
				title: 'Your subscription has ended',
				body: 'Your paid period has expired. Subscribe again to continue using Krona.',
			};
		case 'no_subscription':
		default:
			return {
				title: 'Start your free trial',
				body: 'Krona is a paid subscription with a 7-day free trial. Start checkout to unlock the app — you will not be charged until the trial ends.',
			};
	}
}

export default async function SubscribePage({
	searchParams,
}: {
	searchParams: Promise<{ reason?: string }>;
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
		userIsAdmin({ email: access.email, role: access.role }) ||
		userHasAppAccess(access)
	) {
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

	const computedReason = getAccessBlockReason(access.subscription);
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

	const checkoutUrl = buildCheckoutUrl({
		userId: user.id,
		email: user.email,
		appOrigin: getAppOrigin(),
	});

	const copy = lockedCopy(reason);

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
					<li>• Full access to tasks, projects, notes, routine, invoices & more</li>
					<li>• Cancel anytime from your Lemon Squeezy account</li>
					<li>• Same email as sign-in is pre-filled at checkout when possible</li>
				</ul>
			) : null}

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
