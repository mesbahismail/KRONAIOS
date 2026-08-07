'use client';

import { useCallback, useState } from 'react';
import {
	DEFAULT_BILLING_INTERVAL,
	type BillingInterval,
} from '@/lib/billingPlans';

type CheckoutResponse = {
	url?: string;
	redirectUrl?: string;
	error?: string;
};

export function useStartCheckout(options?: { signInNext?: string }) {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const startCheckout = useCallback(
		async (interval: BillingInterval = DEFAULT_BILLING_INTERVAL) => {
			setLoading(true);
			setError(null);
			try {
				const res = await fetch('/api/subscription/checkout', {
					method: 'POST',
					cache: 'no-store',
					credentials: 'same-origin',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ interval }),
				});

				if (res.status === 401) {
					const next = encodeURIComponent(
						options?.signInNext ?? '/subscribe',
					);
					window.location.href = `/signin?next=${next}`;
					return;
				}

				const data = (await res.json()) as CheckoutResponse;
				if (!res.ok || !data.url) {
					setError(
						data.error ??
							'Could not start checkout. Please try again in a moment.',
					);
					return;
				}

				window.location.href = data.url;
			} catch {
				setError('Could not start checkout. Please try again in a moment.');
			} finally {
				setLoading(false);
			}
		},
		[options?.signInNext],
	);

	return { startCheckout, loading, error };
}
