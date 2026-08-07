'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import BillingIntervalToggle from '@/components/subscribe/BillingIntervalToggle';
import { useStartCheckout } from '@/hooks/useStartCheckout';
import {
	BILLING_PLANS,
	DEFAULT_BILLING_INTERVAL,
	type BillingInterval,
} from '@/lib/billingPlans';
import type { AccessBlockReason } from '@/lib/subscription';
import {
	FREE_TIER_FEATURES,
	PREMIUM_TIER_FEATURES,
} from '@/lib/premiumFeatures';

const ALL_PLAN_FEATURES = [...FREE_TIER_FEATURES, ...PREMIUM_TIER_FEATURES] as const;
const FREE_FEATURE_SET = new Set<string>(FREE_TIER_FEATURES);

type SubscriptionDetails = {
	updatePaymentUrl: string | null;
	portalUrl: string | null;
};

function PlanFeatureRow({
	feature,
	included,
}: {
	feature: string;
	included: boolean;
}) {
	return (
		<li
			className={`flex items-start gap-2 text-left text-sm ${
				included ? 'text-[var(--km-text)]' : 'text-[var(--km-text-muted)]'
			}`}
		>
			{included ? (
				<Check
					size={16}
					className="mt-0.5 shrink-0 text-[var(--krona-accent)]"
					aria-hidden
				/>
			) : (
				<X size={16} className="mt-0.5 shrink-0 text-[#f87171]" aria-hidden />
			)}
			<span>{feature}</span>
		</li>
	);
}

export default function SubscribeLockedActions({
	reason,
}: {
	reason: AccessBlockReason;
}) {
	const [details, setDetails] = useState<SubscriptionDetails | null>(null);
	const [refreshing, setRefreshing] = useState(false);
	const [billingInterval, setBillingInterval] = useState<BillingInterval>(
		DEFAULT_BILLING_INTERVAL,
	);
	const {
		startCheckout,
		loading: checkoutLoading,
		error: checkoutError,
	} = useStartCheckout({ signInNext: '/subscribe' });
	const selectedPlan = BILLING_PLANS[billingInterval];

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

	const proCtaLabel = checkoutLoading
		? 'Opening checkout…'
		: reason === 'no_subscription'
			? 'Start 7-day free trial'
			: needsPayment && paymentUrl
				? 'Update payment method'
				: 'Subscribe to Krona Pro';

	const handleProCta = () => {
		if (needsPayment && paymentUrl) {
			window.open(paymentUrl, '_blank', 'noopener,noreferrer');
			return;
		}
		if (showCheckout) {
			void startCheckout(billingInterval);
		}
	};

	return (
		<div className="mt-8 w-full max-w-[57.6rem] text-left">
			<div className="grid gap-6 sm:grid-cols-2">
				{/* Free plan */}
				<section
					className="flex flex-col rounded-[var(--km-radius-xl,28px)] border border-[var(--km-border)] bg-[var(--km-surface)] p-6 text-left"
					aria-labelledby="free-plan-title"
				>
					<div className="flex items-center justify-between gap-2">
						<h2
							id="free-plan-title"
							className="text-lg font-semibold text-[var(--km-text)]"
						>
							Free Plan
						</h2>
						<span className="rounded-full border border-[var(--km-border)] bg-[var(--km-glass-fill)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--km-text-muted)]">
							Current
						</span>
					</div>
					<p className="mt-1 text-sm font-medium text-[var(--km-text-muted)]">
						Starter
					</p>
					<p className="mt-1 text-2xl font-semibold tracking-tight text-[var(--km-text)]">
						Free
					</p>
					<p className="mt-2 text-left text-sm text-[var(--km-text-muted)]">
						Everything you need to plan tasks and stay on top of reminders.
					</p>
					<ul className="mt-5 flex flex-1 flex-col gap-2.5">
						{ALL_PLAN_FEATURES.map((feature) => (
							<PlanFeatureRow
								key={`free-${feature}`}
								feature={feature}
								included={FREE_FEATURE_SET.has(feature)}
							/>
						))}
					</ul>
					<Link
						href="/"
						className="krona-landing-btn mt-6 inline-flex w-full items-center justify-center px-5 py-3 text-sm"
					>
						Continue with free
					</Link>
				</section>

				{/* Pro plan */}
				<section
					className="krona-pro-plan-card relative flex flex-col rounded-[var(--km-radius-xl,28px)] p-6 text-left"
					aria-labelledby="pro-plan-title"
					style={{
						border: '2px solid transparent',
						backgroundImage:
							'linear-gradient(var(--km-surface), var(--km-surface)), var(--km-gradient)',
						backgroundOrigin: 'border-box',
						backgroundClip: 'padding-box, border-box',
						boxShadow:
							'0 0 0 1px color-mix(in srgb, #15a1f1 35%, transparent), 0 0 28px rgba(21, 161, 241, 0.45), 0 0 56px rgba(99, 32, 222, 0.28)',
					}}
				>
					<div
						className="pointer-events-none absolute inset-0 opacity-40"
						style={{
							background:
								'radial-gradient(420px 180px at 80% 0%, color-mix(in srgb, var(--krona-accent) 28%, transparent), transparent)',
						}}
					/>
					<div className="relative flex items-center justify-between gap-2">
						<h2
							id="pro-plan-title"
							className="text-lg font-semibold text-[var(--km-text)]"
						>
							Pro Plan
						</h2>
						<span className="rounded-full border border-[color-mix(in_srgb,var(--krona-accent)_40%,transparent)] bg-[color-mix(in_srgb,var(--krona-accent)_16%,transparent)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--krona-accent)]">
							Recommended
						</span>
					</div>
					{showCheckout ? (
						<div className="relative mt-3">
							<BillingIntervalToggle
								value={billingInterval}
								onChange={setBillingInterval}
							/>
						</div>
					) : null}
					<p className="relative mt-3 text-2xl font-semibold tracking-tight text-[var(--km-text)]">
						{selectedPlan.priceLine}
					</p>
					<p className="relative mt-2 text-left text-sm text-[var(--km-text-muted)]">
						Unlock the full Krona workspace with a 7-day free trial. Cancel
						anytime.
					</p>
					<ul className="relative mt-5 flex flex-1 flex-col gap-2.5">
						{ALL_PLAN_FEATURES.map((feature) => (
							<PlanFeatureRow
								key={`pro-${feature}`}
								feature={feature}
								included
							/>
						))}
					</ul>

					{needsPayment && portalUrl && paymentUrl !== portalUrl ? (
						<a
							href={portalUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="krona-landing-btn relative mt-4 inline-flex w-full items-center justify-center px-5 py-3 text-sm"
						>
							Manage billing in Lemon Squeezy
						</a>
					) : null}

					{(showCheckout || (needsPayment && paymentUrl)) && (
						<button
							type="button"
							disabled={checkoutLoading}
							onClick={handleProCta}
							className="krona-btn-gradient relative mt-6 inline-flex w-full items-center justify-center px-5 py-3.5 text-sm disabled:opacity-60"
						>
							{proCtaLabel}
						</button>
					)}

					{checkoutError ? (
						<p className="relative mt-2 text-center text-xs text-destructive">
							{checkoutError}
						</p>
					) : null}
				</section>
			</div>

			<div className="mt-6 flex flex-col items-center gap-2 text-center">
				<button
					type="button"
					disabled={refreshing}
					onClick={() => void handleRefresh()}
					className="text-sm text-[var(--km-text-muted)] underline-offset-2 hover:underline disabled:opacity-60"
				>
					{refreshing ? 'Checking access…' : 'Refresh access'}
				</button>
				<Link
					href="/settings?tab=subscription"
					className="text-sm text-[var(--km-text-muted)] underline-offset-2 hover:underline"
				>
					View subscription details
				</Link>
			</div>
		</div>
	);
}
