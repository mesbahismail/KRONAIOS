import {
	BILLING_PLANS,
	type BillingInterval,
} from '@/lib/billingPlans';
import {
	getLemonSqueezyMonthlyVariantId,
	getLemonSqueezyYearlyVariantId,
} from '@/lib/lemonsqueezyConfig';

export type PurchaseEventDraft = {
	lemonOrderId: string;
	value: number;
	currency: string;
	itemId: string;
	itemName: string;
	variantId?: string | null;
	sourceEvent?: string | null;
};

type LemonPurchasePayload = {
	meta?: {
		event_name?: string;
		custom_data?: Record<string, string | number | boolean>;
	};
	data?: {
		id?: string;
		type?: string;
		attributes?: Record<string, unknown>;
	};
};

function asNumber(value: unknown): number | null {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
		return Number(value);
	}
	return null;
}

function asString(value: unknown): string | null {
	if (value == null) return null;
	const s = String(value).trim();
	return s.length > 0 ? s : null;
}

/** Lemon amounts are integer cents. */
export function lemonCentsToMajor(cents: number): number {
	return Math.round(cents) / 100;
}

export function resolvePlanFromVariantId(variantId: string | null | undefined): {
	interval: BillingInterval | null;
	itemId: string;
	itemName: string;
	fallbackValue: number;
} {
	const monthlyId = getLemonSqueezyMonthlyVariantId();
	const yearlyId = getLemonSqueezyYearlyVariantId();
	const id = variantId?.trim() || null;

	if (id && monthlyId && id === monthlyId) {
		return {
			interval: 'monthly',
			itemId: `krona_pro_monthly_${id}`,
			itemName: `Krona Pro (${BILLING_PLANS.monthly.label})`,
			fallbackValue: 9,
		};
	}
	if (id && yearlyId && id === yearlyId) {
		return {
			interval: 'yearly',
			itemId: `krona_pro_yearly_${id}`,
			itemName: `Krona Pro (${BILLING_PLANS.yearly.label})`,
			fallbackValue: 86,
		};
	}
	if (id) {
		return {
			interval: null,
			itemId: `krona_pro_${id}`,
			itemName: 'Krona Pro',
			fallbackValue: 86,
		};
	}
	return {
		interval: null,
		itemId: 'krona_pro',
		itemName: 'Krona Pro',
		fallbackValue: 86,
	};
}

/**
 * Extract a paid purchase from Lemon webhook payloads:
 * - subscription_payment_success / subscription_payment_recovered
 * - order_created (status=paid)
 * Never returns unpaid / zero-value checkouts.
 */
export function parsePurchaseFromLemonWebhook(
	payload: LemonPurchasePayload,
): PurchaseEventDraft | null {
	const eventName = payload.meta?.event_name?.trim() || null;
	const data = payload.data;
	const attrs = data?.attributes;
	if (!attrs || !eventName) return null;

	const type = data?.type ?? '';

	if (
		eventName === 'subscription_payment_success' ||
		eventName === 'subscription_payment_recovered'
	) {
		const status = asString(attrs.status)?.toLowerCase();
		if (status && status !== 'paid') return null;

		const orderId = asString(attrs.order_id) || asString(data?.id) || null;
		if (!orderId) return null;

		const cents = asNumber(attrs.total_usd) ?? asNumber(attrs.total) ?? null;
		if (cents == null || cents <= 0) return null;

		const currency = (asString(attrs.currency) || 'USD').toUpperCase();
		const variantId =
			asString(attrs.variant_id) ||
			asString(
				(attrs.first_order_item as { variant_id?: unknown } | undefined)
					?.variant_id,
			);
		const plan = resolvePlanFromVariantId(variantId);
		const productName = asString(attrs.product_name);
		const variantName = asString(attrs.variant_name);

		return {
			lemonOrderId: orderId,
			value: lemonCentsToMajor(cents),
			currency,
			itemId: plan.itemId,
			itemName:
				productName && variantName
					? `${productName} (${variantName})`
					: productName || plan.itemName,
			variantId,
			sourceEvent: eventName,
		};
	}

	if (eventName === 'order_created' || type === 'orders') {
		if (eventName !== 'order_created') return null;
		const status = asString(attrs.status)?.toLowerCase();
		if (status !== 'paid') return null;

		const orderId = asString(data?.id) || asString(attrs.order_number);
		if (!orderId) return null;

		const cents = asNumber(attrs.total_usd) ?? asNumber(attrs.total) ?? null;
		if (cents == null || cents <= 0) return null;

		const currency = (asString(attrs.currency) || 'USD').toUpperCase();
		const firstItem = attrs.first_order_item as
			| {
					variant_id?: unknown;
					product_name?: unknown;
					variant_name?: unknown;
			  }
			| undefined;
		const variantId = asString(firstItem?.variant_id);
		const plan = resolvePlanFromVariantId(variantId);
		const productName = asString(firstItem?.product_name);
		const variantName = asString(firstItem?.variant_name);

		return {
			lemonOrderId: orderId,
			value: lemonCentsToMajor(cents),
			currency,
			itemId: plan.itemId,
			itemName:
				productName && variantName
					? `${productName} (${variantName})`
					: productName || plan.itemName,
			variantId,
			sourceEvent: eventName,
		};
	}

	return null;
}
