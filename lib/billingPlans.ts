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
		priceLabel: '$9',
		priceSuffix: 'monthly',
		/** Short line under the Pro title */
		priceLine: '$9 monthly',
	},
	yearly: {
		interval: 'yearly' as const,
		label: 'Yearly',
		priceLabel: '$86',
		priceSuffix: 'yearly',
		priceLine: '$86 yearly',
	},
} as const;

/** Default Lemon Squeezy API variant id for Krona Pro yearly. */
export const DEFAULT_YEARLY_VARIANT_ID = '1778511';

/** Preferred default when both plans exist — yearly is the live Lemon product. */
export const DEFAULT_BILLING_INTERVAL: BillingInterval = 'yearly';
