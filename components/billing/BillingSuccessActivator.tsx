'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { trackPurchase } from '@/lib/analytics/ga';
import { DASHBOARD_UPGRADE_SUCCESS_URL } from '@/lib/subscription';

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 45;

type AccessStatus = { hasAccess: boolean; role?: string };

type PendingPurchase = {
	transactionId: string;
	value: number;
	currency: string;
	itemId: string;
	itemName: string;
};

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

async function fetchPendingPurchases(): Promise<PendingPurchase[]> {
	const res = await fetch('/api/subscription/purchase-events', {
		cache: 'no-store',
		credentials: 'same-origin',
	});
	if (!res.ok) return [];
	const data = (await res.json()) as { purchases?: PendingPurchase[] };
	return Array.isArray(data.purchases) ? data.purchases : [];
}

async function markPurchasesTracked(transactionIds: string[]): Promise<void> {
	if (transactionIds.length === 0) return;
	await fetch('/api/subscription/purchase-events', {
		method: 'POST',
		credentials: 'same-origin',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ transactionIds }),
	}).catch(() => {
		// Non-blocking — localStorage still dedupes by order id.
	});
}

/**
 * After Lemon confirms payment (webhook → access), fire GA4 `purchase`
 * once per Lemon order id, then continue to the dashboard.
 */
async function trackPendingPurchases(): Promise<void> {
	// Webhook may land slightly after access flips — retry briefly.
	let purchases: PendingPurchase[] = [];
	for (let i = 0; i < 3; i++) {
		purchases = await fetchPendingPurchases();
		if (purchases.length > 0) break;
		if (i < 2) await new Promise((r) => setTimeout(r, 500));
	}

	if (purchases.length === 0) return;

	const trackedIds: string[] = [];
	await Promise.all(
		purchases.map(
			(purchase) =>
				new Promise<void>((resolve) => {
					trackPurchase(
						{
							transactionId: purchase.transactionId,
							value: purchase.value,
							currency: purchase.currency,
							itemId: purchase.itemId,
							itemName: purchase.itemName,
						},
						{
							onDone: () => {
								trackedIds.push(purchase.transactionId);
								resolve();
							},
						},
					);
				}),
		),
	);

	await markPurchasesTracked(trackedIds);
}

export default function BillingSuccessActivator() {
	const router = useRouter();
	const [phase, setPhase] = useState<'checking' | 'waiting' | 'timedOut'>(
		'checking',
	);

	const finishWithAccess = useCallback(async () => {
		await trackPendingPurchases();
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
				await finishWithAccess();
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
