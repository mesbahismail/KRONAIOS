'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { DASHBOARD_UPGRADE_SUCCESS_URL } from '@/lib/subscription';

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 45;

type AccessStatus = { hasAccess: boolean; role?: string };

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

export default function BillingSuccessActivator() {
	const router = useRouter();
	const [phase, setPhase] = useState<'checking' | 'waiting' | 'timedOut'>(
		'checking',
	);

	const finishWithAccess = useCallback(() => {
		router.replace(DASHBOARD_UPGRADE_SUCCESS_URL);
		router.refresh();
	}, [router]);

	const handleTimedOut = useCallback(() => setPhase('timedOut'), []);

	useEffect(() => {
		let cancelled = false;
		let attempts = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;

		async function poll() {
			if (cancelled) return;

			const status = await syncSubscriptionAccess();
			if (cancelled) return;

			if (status === 'unauthorized') {
				router.replace('/signin?next=/billing/success');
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

			setPhase((current) => (current === 'checking' ? 'waiting' : current));
			timer = setTimeout(poll, POLL_INTERVAL_MS);
		}

		setPhase('checking');
		attempts = 0;
		void poll();

		return () => {
			cancelled = true;
			if (timer) clearTimeout(timer);
		};
	}, [finishWithAccess, handleTimedOut, router]);

	return (
		<div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col justify-center px-6 py-12">
			<h1 className="text-2xl font-semibold tracking-tight">
				{phase === 'timedOut' ? 'Almost there' : 'Payment successful'}
			</h1>
			<p className="mt-3 text-sm leading-relaxed text-muted-foreground">
				{phase === 'timedOut'
					? 'Your subscription is still syncing. You can wait a moment and try again, or go to your dashboard.'
					: "Payment successful. We're activating your Krona Pro workspace."}
			</p>

			{phase !== 'timedOut' ? (
				<p
					className="mt-6 text-sm text-muted-foreground"
					role="status"
					aria-live="polite"
				>
					{phase === 'checking'
						? 'Confirming your subscription…'
						: "This can take a few seconds. Please don't close this page."}
				</p>
			) : null}

			{phase === 'timedOut' ? (
				<div className="mt-8 flex flex-col gap-3">
					<Button className="w-full" onClick={() => router.refresh()}>
						Check again
					</Button>
				</div>
			) : null}

			<div className="mt-8">
				<Button asChild variant="outline" className="w-full" size="lg">
					<Link href="/dashboard">Go to dashboard</Link>
				</Button>
			</div>
		</div>
	);
}
