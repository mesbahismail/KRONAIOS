'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useStartCheckout } from '@/hooks/useStartCheckout';
import type { AccessBlockReason } from '@/lib/subscription';

type SubscriptionDetails = {
	updatePaymentUrl: string | null;
	portalUrl: string | null;
};

export default function SubscribeLockedActions({
	reason,
}: {
	reason: AccessBlockReason;
}) {
	const [details, setDetails] = useState<SubscriptionDetails | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const {
		startCheckout,
		loading: checkoutLoading,
		error: checkoutError,
	} = useStartCheckout({ signInNext: '/subscribe' });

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
			const syncRes = await fetch('/api/subscription/sync', {
				method: 'POST',
				credentials: 'same-origin',
			});
			const syncData = (await syncRes.json()) as {
				hasAccess?: boolean;
				synced?: boolean;
				syncConfigured?: boolean;
			};
			const next = await loadDetails();
			setDetails(next);
			if (syncData.hasAccess) {
				window.location.href = '/dashboard?upgrade=success';
				return;
			}
			if (syncData.syncConfigured === false) {
				console.warn(
					'[subscribe] Lemon Squeezy API is not configured on this deployment',
				);
			}
		} finally {
			setRefreshing(false);
		}
	};

	const paymentUrl = details?.updatePaymentUrl ?? details?.portalUrl ?? null;
	const portalUrl = details?.portalUrl ?? paymentUrl;
	const needsPayment =
		reason === 'payment_required' || reason === 'trial_expired';
	const needsRenewal =
		reason === 'subscription_ended' || reason === 'trial_expired';
	const showCheckout = reason === 'no_subscription' || needsRenewal;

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

			{showCheckout ? (
				<Button
					type="button"
					className="w-full"
					size="lg"
					disabled={checkoutLoading}
					onClick={() => void startCheckout()}
				>
					{checkoutLoading
						? 'Opening checkout…'
						: reason === 'no_subscription'
							? 'Start 7-day free trial'
							: 'Subscribe to Krona'}
				</Button>
			) : null}

			{checkoutError ? (
				<p className="text-center text-xs text-destructive">{checkoutError}</p>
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
