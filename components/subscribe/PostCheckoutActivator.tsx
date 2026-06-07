'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 45;

type AccessStatus = { hasAccess: boolean; role?: string };

async function fetchAccessStatus(): Promise<AccessStatus | 'unauthorized'> {
	const res = await fetch('/api/subscription/status', {
		method: 'GET',
		cache: 'no-store',
		credentials: 'same-origin',
	});
	if (res.status === 401) return 'unauthorized';
	if (!res.ok) return { hasAccess: false };

	const data = (await res.json()) as {
		hasAccess?: boolean;
		role?: string;
		admin?: boolean;
	};
	const isAdmin = data.admin === true || data.role === 'admin';
	return {
		hasAccess: Boolean(data.hasAccess) || isAdmin,
		role: data.role,
	};
}

async function syncSubscriptionAccess(): Promise<AccessStatus | 'unauthorized'> {
	const res = await fetch('/api/subscription/sync', {
		method: 'POST',
		cache: 'no-store',
		credentials: 'same-origin',
	});
	if (res.status === 401) return 'unauthorized';
	if (!res.ok) return { hasAccess: false };

	const data = (await res.json()) as {
		hasAccess?: boolean;
		role?: string;
		admin?: boolean;
	};
	const isAdmin = data.admin === true || data.role === 'admin';
	return {
		hasAccess: Boolean(data.hasAccess) || isAdmin,
		role: data.role,
	};
}

export default function PostCheckoutActivator() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const isActivating = searchParams.get('checkout') === 'success';

	const [phase, setPhase] = useState<'checking' | 'waiting' | 'timedOut'>('checking');

	const finishWithAccess = useCallback(() => {
		router.replace('/');
		router.refresh();
	}, [router]);

	const handleTimedOut = useCallback(() => setPhase('timedOut'), []);

	useEffect(() => {
		if (!isActivating) return;

		let cancelled = false;
		let attempts = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;

		async function poll() {
			if (cancelled) return;

			const status =
				attempts === 0
					? await fetchAccessStatus()
					: await syncSubscriptionAccess();
			if (cancelled) return;

			if (status === 'unauthorized') {
				router.replace('/signin');
				return;
			}
			if (status.hasAccess) {
				finishWithAccess();
				return;
			}

			attempts += 1;
			if (attempts >= MAX_ATTEMPTS) {
				handleTimedOut();
				return;
			}

			setPhase((p) => (p === 'checking' ? 'waiting' : p));
			timer = setTimeout(poll, POLL_INTERVAL_MS);
		}

		setPhase('checking');
		attempts = 0;
		void poll();

		return () => {
			cancelled = true;
			if (timer) clearTimeout(timer);
		};
	}, [isActivating, finishWithAccess, handleTimedOut, router]);

	if (!isActivating) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 px-6 backdrop-blur-sm">
			<div className="w-full max-w-md text-center">
				<h1 className="text-2xl font-semibold tracking-tight">
					{phase === 'timedOut' ? 'Almost there' : 'Payment successful'}
				</h1>
				<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
					{phase === 'timedOut'
						? 'Your subscription is still syncing. Try again in a moment or use Refresh access on the subscribe page.'
						: 'Thanks for subscribing. Opening your dashboard…'}
				</p>

				{phase !== 'timedOut' && (
					<p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
						{phase === 'checking'
							? 'Confirming your subscription…'
							: 'Setting up your account…'}
					</p>
				)}

				{phase === 'timedOut' && (
					<div className="mt-8 flex flex-col gap-3">
						<Button className="w-full" onClick={() => router.refresh()}>
							Check again
						</Button>
						<Button asChild variant="outline" className="w-full">
							<Link href="/subscribe">Back to subscribe</Link>
						</Button>
					</div>
				)}
			</div>
		</div>
	);
}
