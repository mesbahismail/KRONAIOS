'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import SubscribeSuccessPoller from '@/components/subscribe/SubscribeSuccessPoller';
import { Button } from '@/components/ui/button';

export default function SubscribeSuccessPage() {
	const router = useRouter();
	const [phase, setPhase] = useState<'checking' | 'waiting' | 'timedOut'>('checking');
	const [authMissing, setAuthMissing] = useState(false);

	const handleTimedOut = useCallback(() => setPhase('timedOut'), []);

	useEffect(() => {
		let cancelled = false;

		async function initialCheck() {
			const res = await fetch('/api/subscription/status', {
				cache: 'no-store',
				credentials: 'same-origin',
			});

			if (cancelled) return;

			if (res.status === 401) {
				setAuthMissing(true);
				router.replace('/signin');
				return;
			}

			if (res.ok) {
				const data = (await res.json()) as { hasAccess?: boolean };
				if (data.hasAccess) {
					router.replace('/');
					return;
				}
			}

			setPhase('waiting');
		}

		void initialCheck();

		return () => {
			cancelled = true;
		};
	}, [router]);

	if (authMissing) {
		return null;
	}

	return (
		<div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-center px-6 py-12 text-center">
			<h1 className="text-2xl font-semibold tracking-tight">
				{phase === 'timedOut' ? 'Almost there' : 'Payment successful'}
			</h1>
			<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
				{phase === 'timedOut'
					? 'Your subscription is still syncing. This usually takes under a minute — try again shortly.'
					: 'Thanks for subscribing. We are activating your trial and will open your dashboard automatically.'}
			</p>

			{phase === 'waiting' && <SubscribeSuccessPoller onTimedOut={handleTimedOut} />}

			{phase === 'checking' && (
				<p className="mt-6 text-sm text-muted-foreground" role="status">
					Checking your subscription…
				</p>
			)}

			{phase === 'timedOut' && (
				<div className="mt-8 flex flex-col gap-3">
					<Button className="w-full" onClick={() => window.location.reload()}>
						Check again
					</Button>
					<Button asChild variant="outline" className="w-full">
						<Link href="/subscribe">Back to subscribe</Link>
					</Button>
				</div>
			)}
		</div>
	);
}
