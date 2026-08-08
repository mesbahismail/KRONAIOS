'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackPurchase } from '@/lib/analytics/ga';

type PendingPurchase = {
	transactionId: string;
	value: number;
	currency: string;
	itemId: string;
	itemName: string;
};

/**
 * Drains Lemon-confirmed purchase receipts into GA4 `purchase` events.
 * Covers /billing/success and later app visits (e.g. renewals) without duplicates.
 */
export default function PurchaseEventDrain() {
	const pathname = usePathname();

	useEffect(() => {
		if (!pathname) return;
		const relevant =
			pathname === '/' ||
			pathname === '/billing/success' ||
			pathname.startsWith('/dashboard') ||
			pathname.startsWith('/projects') ||
			pathname.startsWith('/subscribe');
		if (!relevant) return;

		let cancelled = false;

		async function drain() {
			const res = await fetch('/api/subscription/purchase-events', {
				cache: 'no-store',
				credentials: 'same-origin',
			});
			if (cancelled || res.status === 401 || !res.ok) return;

			const data = (await res.json()) as { purchases?: PendingPurchase[] };
			const purchases = Array.isArray(data.purchases) ? data.purchases : [];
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

			if (cancelled || trackedIds.length === 0) return;

			await fetch('/api/subscription/purchase-events', {
				method: 'POST',
				credentials: 'same-origin',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ transactionIds: trackedIds }),
			}).catch(() => undefined);
		}

		void drain();
		return () => {
			cancelled = true;
		};
	}, [pathname]);

	return null;
}
