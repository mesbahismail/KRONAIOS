import Link from 'next/link';
import { redirect } from 'next/navigation';
import { hasAppAccess } from '@/lib/subscription';
import { Button } from '@/components/ui/button';
import { createClient } from '@/utils/supabase/server';

export default async function SubscribeSuccessPage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/signin');
	}

	const { data: subscription } = await supabase
		.from('user_subscriptions')
		.select('status,trial_ends_at,current_period_end,ends_at')
		.eq('user_id', user.id)
		.maybeSingle();

	if (hasAppAccess(subscription)) {
		redirect('/');
	}

	return (
		<div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-center px-6 py-12 text-center">
			<h1 className="text-2xl font-semibold tracking-tight">Activating your trial</h1>
			<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
				Thanks for subscribing. It can take a minute for your account to update after
				checkout. Refresh this page, or open the app once access is ready.
			</p>

			<div className="mt-8 flex flex-col gap-3">
				<Button asChild className="w-full">
					<Link href="/subscribe/success">Check again</Link>
				</Button>
				<Button asChild variant="outline" className="w-full">
					<Link href="/subscribe">Back to subscribe</Link>
				</Button>
			</div>
		</div>
	);
}
