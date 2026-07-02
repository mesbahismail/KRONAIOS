import {
	isCancelledDuringTrial,
	type SubscriptionStatus,
} from '@/lib/subscription';

export function subscriptionStatusLabel(status: SubscriptionStatus): string {
	switch (status) {
		case 'trialing':
			return 'Free trial';
		case 'active':
			return 'Active';
		case 'past_due':
			return 'Past due';
		case 'cancelled':
			return 'Cancelled';
		case 'expired':
			return 'Expired';
		case 'paused':
			return 'Paused';
		default:
			return 'No subscription';
	}
}

export function subscriptionStatusChipColor(
	status: SubscriptionStatus,
): 'success' | 'warning' | 'danger' | 'neutral' {
	switch (status) {
		case 'trialing':
		case 'active':
			return 'success';
		case 'past_due':
		case 'paused':
			return 'warning';
		case 'cancelled':
		case 'expired':
			return 'danger';
		default:
			return 'neutral';
	}
}

export function formatSubscriptionDate(iso: string | null | undefined): string {
	if (!iso) return '—';
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '—';
	return date.toLocaleDateString(undefined, {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	});
}

export function resolveBillingDate(sub: {
	status: SubscriptionStatus;
	trial_ends_at?: string | null;
	current_period_end?: string | null;
	ends_at?: string | null;
}): { label: string; date: string | null } {
	if (sub.status === 'cancelled') {
		if (
			isCancelledDuringTrial({
				status: sub.status,
				trial_ends_at: sub.trial_ends_at ?? null,
				current_period_end: sub.current_period_end ?? null,
				ends_at: sub.ends_at ?? null,
			})
		) {
			return { label: 'Trial cancelled', date: null };
		}
		return {
			label: 'Access until',
			date: sub.ends_at ?? sub.current_period_end ?? null,
		};
	}
	if (sub.status === 'expired') {
		return {
			label: 'Access until',
			date: sub.ends_at ?? sub.current_period_end ?? null,
		};
	}
	if (sub.status === 'trialing') {
		return {
			label: 'Trial ends',
			date: sub.trial_ends_at ?? sub.current_period_end ?? null,
		};
	}
	if (sub.status === 'inactive') {
		return { label: 'Next payment', date: null };
	}
	return {
		label: 'Next payment',
		date: sub.current_period_end ?? sub.trial_ends_at ?? null,
	};
}

export function formatPaymentMethodLabel(input: {
	cardBrand?: string | null;
	cardLastFour?: string | null;
}): string {
	const brand = input.cardBrand?.trim();
	const lastFour = input.cardLastFour?.trim();
	if (brand && lastFour) {
		return `${brand} ···· ${lastFour}`;
	}
	if (lastFour) return `Card ···· ${lastFour}`;
	return 'Managed with Lemon Squeezy';
}
