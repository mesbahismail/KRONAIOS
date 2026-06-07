import Link from 'next/link';
import { redirect } from 'next/navigation';
import SignOutLink from '@/components/auth/SignOutLink';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import { getAppOrigin } from '@/lib/lemonsqueezyConfig';
import { buildCheckoutUrl } from '@/lib/subscription';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { Button } from '@/components/ui/button';
import { createClient } from '@/utils/supabase/server';

export default async function SubscribePage() {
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

	const checkoutUrl = buildCheckoutUrl({
		userId: user.id,
		email: user.email,
		appOrigin: getAppOrigin(),
	});

	return (
		<div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-center px-6 py-12">
			<h1 className="text-2xl font-semibold tracking-tight">Start your free trial</h1>
			<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
				Krona is a paid subscription with a <strong>7-day free trial</strong>. Start
				checkout to unlock the app — you will not be charged until the trial ends.
			</p>

			<ul className="mt-6 space-y-2 text-sm text-muted-foreground">
				<li>• Full access to tasks, projects, notes, routine, invoices & more</li>
				<li>• Cancel anytime from your Lemon Squeezy account</li>
				<li>• Same email as sign-in is pre-filled at checkout when possible</li>
			</ul>

			<Button asChild className="mt-8 w-full" size="lg">
				<a href={checkoutUrl}>Start 7-day free trial</a>
			</Button>

			<p className="mt-4 text-center text-xs text-muted-foreground">
				Already subscribed?{' '}
				<Link href="/?checkout=success" className="underline underline-offset-2">
					Refresh access
				</Link>
			</p>

			<p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
				By starting checkout you agree to our{' '}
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
