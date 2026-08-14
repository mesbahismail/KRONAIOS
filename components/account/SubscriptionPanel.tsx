'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Box from '@mui/joy/Box';
import Button from '@mui/joy/Button';
import Chip from '@mui/joy/Chip';
import Divider from '@mui/joy/Divider';
import Typography from '@mui/joy/Typography';
import { CreditCard, ExternalLink, RefreshCw, Zap } from 'lucide-react';
import BillingIntervalToggle from '@/components/subscribe/BillingIntervalToggle';
import BillingPlanPrice from '@/components/subscribe/BillingPlanPrice';
import {
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
} from '@/lib/kronaStyles';
import {
	DEFAULT_BILLING_INTERVAL,
	type BillingInterval,
} from '@/lib/billingPlans';
import {
	isCancelledDuringTrial,
	type SubscriptionStatus,
} from '@/lib/subscription';
import { subscriptionStatusChipColor } from '@/lib/subscriptionDisplay';
import { SubscriptionPanelSkeleton } from '@/components/krona/KronaPageSkeletons';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import { useStartCheckout } from '@/hooks/useStartCheckout';

type SubscriptionDetails = {
	isAdmin: boolean;
	hasAccess: boolean;
	planName: string;
	status: SubscriptionStatus;
	statusLabel: string;
	nextPaymentLabel: string;
	nextPaymentDateFormatted: string;
	trialEndsAt: string | null;
	paymentMethod: string;
	portalUrl: string | null;
	updatePaymentUrl: string | null;
	checkoutUrl: string | null;
};

function DetailRow({
	label,
	value,
}: {
	label: string;
	value: React.ReactNode;
}) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'flex-start',
				justifyContent: 'space-between',
				gap: 2,
				py: 1.25,
			}}
		>
			<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
				{label}
			</Typography>
			<Typography
				level="body-sm"
				sx={{
					color: 'var(--krona-text)',
					fontWeight: 600,
					textAlign: 'right',
				}}
			>
				{value}
			</Typography>
		</Box>
	);
}

export default function SubscriptionPanel() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [loading, setLoading] = React.useState(true);
	const [refreshing, setRefreshing] = React.useState(false);
	const [details, setDetails] = React.useState<SubscriptionDetails | null>(
		null,
	);
	const [billingInterval, setBillingInterval] =
		React.useState<BillingInterval>(DEFAULT_BILLING_INTERVAL);
	const {
		startCheckout,
		loading: checkoutLoading,
		error: checkoutError,
	} = useStartCheckout({ signInNext: '/settings?tab=subscription' });
	const loadDetails = React.useCallback(async () => {
		const res = await fetch('/api/subscription/details', {
			cache: 'no-store',
			credentials: 'same-origin',
		});
		if (!res.ok) {
			throw new Error('Could not load subscription details.');
		}
		return (await res.json()) as SubscriptionDetails;
	}, []);

	const refreshDetails = React.useCallback(
		async (options?: { syncFirst?: boolean; showToast?: boolean }) => {
			const { syncFirst = false, showToast = false } = options ?? {};
			if (syncFirst) {
				await fetch('/api/subscription/sync', {
					method: 'POST',
					credentials: 'same-origin',
				});
			}
			const next = await loadDetails();
			setDetails(next);
			if (showToast) {
				showKronaSuccess('Subscription refreshed.');
			}
			return next;
		},
		[loadDetails],
	);

	React.useEffect(() => {
		void (async () => {
			try {
				const upgradeSuccess = searchParams.get('upgrade') === 'success';
				await refreshDetails({ syncFirst: upgradeSuccess });
				if (upgradeSuccess) {
					router.replace('/settings?tab=subscription', { scroll: false });
				}
			} catch {
				showKronaError('Could not load your subscription.');
			} finally {
				setLoading(false);
			}
		})();
	}, [refreshDetails, router, searchParams]);

	React.useEffect(() => {
		const onVisible = () => {
			if (document.visibilityState !== 'visible') return;
			void refreshDetails().catch(() => {
				// Keep the last known details if a background refresh fails.
			});
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => document.removeEventListener('visibilitychange', onVisible);
	}, [refreshDetails]);

	const handleRefresh = async () => {
		setRefreshing(true);
		try {
			await refreshDetails({ syncFirst: true, showToast: true });
		} catch {
			showKronaError('Could not refresh subscription. Try again in a moment.');
		} finally {
			setRefreshing(false);
		}
	};

	if (loading) {
		return <SubscriptionPanelSkeleton />;
	}

	if (!details) {
		return (
			<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
				Subscription details are unavailable right now.
			</Typography>
		);
	}

	const manageUrl = details.portalUrl;
	const paymentUrl = details.updatePaymentUrl ?? details.portalUrl;

	const status = details.status;
	const isCancelled = status === 'cancelled';
	const cancelledDuringTrial = isCancelledDuringTrial({
		status,
		trial_ends_at: details.trialEndsAt,
		current_period_end: null,
		ends_at: null,
	});
	const isExpired = status === 'expired';
	const isInactive = status === 'inactive';
	const isActiveLike = ['trialing', 'active', 'past_due', 'paused'].includes(
		status,
	);

	const showBillingPortalActions =
		details.isAdmin || isActiveLike || (isCancelled && Boolean(manageUrl));
	const showCancelWidget =
		isActiveLike && !details.isAdmin && Boolean(manageUrl);
	const showResubscribePrompt =
		!details.isAdmin && (isCancelled || isExpired || isInactive);
	const showStartTrialInCard = isInactive || isExpired;

	return (
		<>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 2,
					mb: 2,
					flexWrap: 'wrap',
				}}
			>
				<Typography level="h4" sx={{ color: 'var(--krona-text)' }}>
					My Subscription
				</Typography>
				<Button
					size="sm"
					variant="outlined"
					startDecorator={<RefreshCw size={16} />}
					loading={refreshing}
					onClick={() => void handleRefresh()}
					sx={kronaSecondaryButtonSx}
				>
					Refresh
				</Button>
			</Box>

			<Box
				sx={{
					p: 2.5,
					borderRadius: '24px',
					border: '1px solid var(--krona-surface-border)',
					bgcolor: 'var(--krona-widget-bg)',
					mb: 2,
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 2,
						mb: 2,
						flexWrap: 'wrap',
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 40,
								height: 40,
								borderRadius: '16px',
								bgcolor: 'var(--krona-accent-16)',
								color: 'var(--krona-text)',
							}}
						>
							<CreditCard size={20} aria-hidden />
						</Box>
						<Box>
							<Typography level="title-md" sx={{ color: 'var(--krona-text)' }}>
								{details.planName}
							</Typography>
							<Typography
								level="body-xs"
								sx={{ color: 'var(--krona-text-muted)' }}
							>
								7-day free trial · billed via Lemon Squeezy
							</Typography>
						</Box>
					</Box>
					<Chip
						size="sm"
						variant="soft"
						color={subscriptionStatusChipColor(details.status)}
						sx={{ fontWeight: 700 }}
					>
						{details.statusLabel}
					</Chip>
				</Box>

				<Divider sx={{ borderColor: 'var(--krona-surface-border)', mb: 0.5 }} />

				<DetailRow label="Status" value={details.statusLabel} />
				<DetailRow
					label={details.nextPaymentLabel}
					value={details.nextPaymentDateFormatted}
				/>
				<DetailRow label="Payment method" value={details.paymentMethod} />

				{showBillingPortalActions ? (
					<Box
						sx={{
							display: 'flex',
							flexDirection: { xs: 'column', sm: 'row' },
							gap: 1,
							mt: 2,
						}}
					>
						{isActiveLike && paymentUrl ? (
						<Button
							component="a"
							href={paymentUrl}
							target="_blank"
							rel="noopener noreferrer"
							endDecorator={<ExternalLink size={16} />}
							data-krona-fill="true"
							sx={{ ...kronaSecondaryButtonSx, flex: 1 }}
						>
							Update payment method
						</Button>
					) : null}
						{manageUrl ? (
						<Button
							component="a"
							href={manageUrl}
							target="_blank"
							rel="noopener noreferrer"
							endDecorator={<ExternalLink size={16} />}
							data-krona-fill="true"
							sx={{ ...kronaSecondaryButtonSx, flex: 1 }}
						>
							Manage subscription
						</Button>
					) : null}
					</Box>
				) : showStartTrialInCard ? (
					<>
						<Box sx={{ mt: 2 }}>
							<BillingIntervalToggle
								value={billingInterval}
								onChange={setBillingInterval}
							/>
						</Box>
						<Box sx={{ mt: 1.5 }}>
							<BillingPlanPrice interval={billingInterval} size="sm" />
						</Box>
						<Button
							onClick={() => void startCheckout(billingInterval)}
							disabled={checkoutLoading}
							startDecorator={
								checkoutLoading ? undefined : <Zap size={16} aria-hidden />
							}
							sx={{ ...kronaPrimaryButtonSx, mt: 1.5 }}
						>
							{checkoutLoading ? 'Opening checkout…' : 'Start 7-day free trial'}
						</Button>
						{checkoutError ? (
							<Typography
								level="body-xs"
								sx={{ color: 'var(--joy-palette-danger-500)', mt: 1 }}
							>
								{checkoutError}
							</Typography>
						) : null}
					</>
				) : null}
			</Box>

			{showResubscribePrompt ? (
				<Box
					sx={{
						p: 2,
						borderRadius: '20px',
						border: '1px solid var(--krona-accent-28)',
						bgcolor: 'var(--krona-accent-10)',
						mb: 2,
					}}
				>
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', mb: 1.25 }}
					>
						{isCancelled
							? cancelledDuringTrial
								? 'Your free trial was cancelled. Premium access has ended. Resubscribe to unlock reminders, challenges, performance, and Krona AI again.'
								: details.nextPaymentDateFormatted !== '—'
									? `Your subscription is cancelled. You still have access until ${details.nextPaymentDateFormatted}. Resubscribe to keep premium features after that.`
									: 'Your subscription is cancelled. Resubscribe to restore premium access.'
							: isExpired
								? 'Your subscription has ended. Resubscribe to unlock premium features again.'
								: 'Start your free trial to unlock reminders, challenges, performance, and Krona AI.'}
					</Typography>
					<BillingIntervalToggle
						value={billingInterval}
						onChange={setBillingInterval}
					/>
					<Box sx={{ mt: 1.25, mb: 1.25 }}>
						<BillingPlanPrice interval={billingInterval} size="sm" />
					</Box>
					<Button
						onClick={() => void startCheckout(billingInterval)}
						disabled={checkoutLoading}
						startDecorator={
							checkoutLoading ? undefined : <Zap size={16} aria-hidden />
						}
						sx={kronaPrimaryButtonSx}
					>
						{checkoutLoading
							? 'Opening checkout…'
							: isInactive
								? 'Start 7-day free trial'
								: 'Resubscribe to Krona'}
					</Button>
					{checkoutError ? (
						<Typography
							level="body-xs"
							sx={{ color: 'var(--joy-palette-danger-500)', mt: 1 }}
						>
							{checkoutError}
						</Typography>
					) : null}
				</Box>
			) : null}

			{showCancelWidget ? (
				<Box
					sx={{
						p: 2,
						borderRadius: '20px',
						border: '1px solid rgba(248, 113, 113, 0.24)',
						bgcolor: 'rgba(248, 113, 113, 0.08)',
					}}
				>
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', mb: 1.25 }}
					>
						To cancel your subscription, open your Lemon Squeezy customer
						portal. You will keep access until the end of the current billing
						period.
					</Typography>
					<Button
						component="a"
						href={manageUrl!}
						target="_blank"
						rel="noopener noreferrer"
						variant="soft"
						color="danger"
						endDecorator={<ExternalLink size={16} />}
					>
						Cancel subscription
					</Button>
				</Box>
			) : null}

			<Typography
				level="body-xs"
				sx={{ color: 'var(--krona-text-muted)', mt: 2, maxWidth: 520 }}
			>
				Payments and billing are securely handled by{' '}
				<Box
					component="a"
					href="https://www.lemonsqueezy.com"
					target="_blank"
					rel="noopener noreferrer"
					sx={{ color: 'inherit', textDecoration: 'underline' }}
				>
					Lemon Squeezy
				</Box>
				. Changes to your card or subscription may take a minute to appear here
				— use Refresh if needed.
			</Typography>
		</>
	);
}
