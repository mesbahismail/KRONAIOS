'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { AccessBlockReason } from '@/lib/subscription';

type SubscriptionDetails = {
	updatePaymentUrl: string | null;
	portalUrl: string | null;
	checkoutUrl: string | null;
};

export default function SubscribeLockedActions({
	reason,
	checkoutUrl,
}: {
	reason: AccessBlockReason;
	checkoutUrl: string;
}) {
	const [details, setDetails] = useState<SubscriptionDetails | null>(null);
	const [refreshing, setRefreshing] = useState(false);

	const loadDetails = useCallback(async () => {
		const res = await fetch('/api/subscription/details', {
			cache: 'no-store',
			credentials: 'same-origin',
		});
		if (!res.ok) return null;
		return (await res.json()) as SubscriptionDetails;
	}, []);

	useEffect(() => {
		void loadDetails().then(setDetails);
	}, [loadDetails]);

	const handleRefresh = async () => {
		setRefreshing(true);
		try {
			await fetch('/api/subscription/sync', {
				method: 'POST',
				credentials: 'same-origin',
			});
			const next = await loadDetails();
			setDetails(next);
			const statusRes = await fetch('/api/subscription/status', {
				cache: 'no-store',
				credentials: 'same-origin',
			});
			if (statusRes.ok) {
				const status = (await statusRes.json()) as { hasAccess?: boolean };
				if (status.hasAccess) {
					window.location.href = '/';
				}
			}
		} finally {
			setRefreshing(false);
		}
	};

	const paymentUrl = details?.updatePaymentUrl ?? details?.portalUrl ?? null;
	const portalUrl = details?.portalUrl ?? paymentUrl;
	const renewUrl = details?.checkoutUrl ?? checkoutUrl;
	const needsPayment =
		reason === 'payment_required' || reason === 'trial_expired';
	const needsRenewal =
		reason === 'subscription_ended' || reason === 'trial_expired';

	return (
		<div className="mt-8 flex flex-col gap-3">
			{needsPayment && paymentUrl ? (
				<Button asChild className="w-full" size="lg">
					<a href={paymentUrl} target="_blank" rel="noopener noreferrer">
						Update payment method
					</a>
				</Button>
			) : null}

			{needsPayment && portalUrl ? (
				<Button asChild className="w-full" variant="outline" size="lg">
					<a href={portalUrl} target="_blank" rel="noopener noreferrer">
						Manage billing in Lemon Squeezy
					</a>
				</Button>
			) : null}

			{needsRenewal ? (
				<Button asChild className="w-full" size="lg">
					<a href={renewUrl}>Subscribe to Krona</a>
				</Button>
			) : null}

			{reason === 'no_subscription' ? (
				<Button asChild className="w-full" size="lg">
					<a href={checkoutUrl}>Start 7-day free trial</a>
				</Button>
			) : null}

			<Button
				type="button"
				variant="outline"
				className="w-full"
				size="lg"
				disabled={refreshing}
				onClick={() => void handleRefresh()}
			>
				{refreshing ? 'Checking access…' : 'Refresh access'}
			</Button>

			<p className="text-center text-xs text-muted-foreground">
				<Link
					href="/settings?tab=subscription"
					className="underline underline-offset-2"
				>
					View subscription details
				</Link>
			</p>
		</div>
	);
}
