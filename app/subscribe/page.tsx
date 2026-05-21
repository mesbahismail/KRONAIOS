import Link from 'next/link';
import { redirect } from 'next/navigation';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import { buildCheckoutUrl, hasAppAccess } from '@/lib/subscription';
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

	const { data: subscription } = await supabase
		.from('user_subscriptions')
		.select('status,trial_ends_at,current_period_end,ends_at,portal_url')
		.eq('user_id', user.id)
		.maybeSingle();

	if (hasAppAccess(subscription)) {
		redirect('/');
	}

	const appOrigin =
		process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
		(process.env.VERCEL_URL
			? `https://${process.env.VERCEL_URL}`
			: 'http://localhost:3000');

	const checkoutUrl = buildCheckoutUrl({
		userId: user.id,
		email: user.email,
		appOrigin,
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
				<Link href="/subscribe/success" className="underline underline-offset-2">
					Refresh access
				</Link>
			</p>

			<p className="mt-8 text-center text-xs text-muted-foreground">
				<Link href="/signin" className="underline underline-offset-2">
					Sign out
				</Link>
			</p>
		</div>
	);
}
