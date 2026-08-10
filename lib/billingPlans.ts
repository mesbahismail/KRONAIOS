export type BillingInterval = 'monthly' | 'yearly';

export const BILLING_INTERVALS = ['monthly', 'yearly'] as const;

export function isBillingInterval(value: unknown): value is BillingInterval {
	return value === 'monthly' || value === 'yearly';
}

/** Display copy for Pro checkout (matches Lemon Squeezy prices). */
export const BILLING_PLANS = {
	monthly: {
		interval: 'monthly' as const,
		label: 'Monthly',
		priceLabel: '$16',
		priceSuffix: 'monthly',
		/** Short line under the Pro title */
		priceLine: '$16 monthly',
	},
	yearly: {
		interval: 'yearly' as const,
		label: 'Yearly',
		priceLabel: '$134',
		priceSuffix: 'yearly',
		priceLine: '$134 yearly',
	},
} as const;

/** Default Lemon Squeezy API variant id for Krona Pro monthly. */
export const DEFAULT_MONTHLY_VARIANT_ID = '1993100';

/** Default Lemon Squeezy API variant id for Krona Pro yearly. */
export const DEFAULT_YEARLY_VARIANT_ID = '1778511';

/** Preferred default billing tab on upgrade. */
export const DEFAULT_BILLING_INTERVAL: BillingInterval = 'monthly';
