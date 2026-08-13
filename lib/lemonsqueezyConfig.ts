import {
	DEFAULT_MONTHLY_VARIANT_ID,
	DEFAULT_YEARLY_VARIANT_ID,
	type BillingInterval,
} from '@/lib/billingPlans';

/** Parse LEMONSQUEEZY_STORE_ID — accepts `381977` or dashboard URL. */
export function getLemonSqueezyStoreId(): string | null {
	const raw = process.env.LEMONSQUEEZY_STORE_ID?.trim();
	if (!raw) return null;

	const fromUrl = raw.match(/\/stores\/(\d+)/i);
	if (fromUrl) return fromUrl[1];

	if (/^\d+$/.test(raw)) return raw;

	return null;
}

export function getLemonSqueezyApiKey(): string | null {
	return process.env.LEMONSQUEEZY_API_KEY?.trim() || null;
}

export function getLemonSqueezyWebhookSecret(): string | null {
	const raw = process.env.LEMONSQUEEZY_WEBHOOK_SECRET?.trim();
	if (!raw) return null;
	// Tolerate copy-paste like `LEMONSQUEEZY_WEBHOOK_SECRET=2452752214`
	const prefixed = raw.match(/^LEMONSQUEEZY_WEBHOOK_SECRET=(.+)$/i);
	return (prefixed ? prefixed[1] : raw).trim() || null;
}

export const LEMON_CHECKOUT_BUY_SLUG = '8048262e-0da2-41ed-9650-20cc11ee1200';

/** Public affiliate signup hub. */
export const LEMON_AFFILIATE_URL = 'https://krona.lemonsqueezy.com/affiliates';

function numericVariantId(raw: string | undefined | null): string | null {
	const value = raw?.trim();
	if (!value) return null;
	return /^\d+$/.test(value) ? value : null;
}

/**
 * Numeric variant ID for the Checkouts API (Product → variant → Copy ID).
 * Prefer getLemonSqueezyVariantIdForInterval('monthly' | 'yearly').
 */
export function getLemonSqueezyApiVariantId(): string | null {
	return (
		getLemonSqueezyVariantIdForInterval('yearly') ??
		getLemonSqueezyVariantIdForInterval('monthly')
	);
}

/** Monthly Pro variant — LEMONSQUEEZY_MONTHLY_VARIANT_ID, else default 1993100. */
export function getLemonSqueezyMonthlyVariantId(): string | null {
	return (
		numericVariantId(process.env.LEMONSQUEEZY_MONTHLY_VARIANT_ID) ??
		numericVariantId(DEFAULT_MONTHLY_VARIANT_ID)
	);
}

/**
 * Yearly Pro variant — LEMONSQUEEZY_YEARLY_VARIANT_ID, else LEMONSQUEEZY_VARIANT_ID,
 * else default 1778511.
 */
export function getLemonSqueezyYearlyVariantId(): string | null {
	return (
		numericVariantId(process.env.LEMONSQUEEZY_YEARLY_VARIANT_ID) ??
		numericVariantId(process.env.LEMONSQUEEZY_VARIANT_ID) ??
		numericVariantId(DEFAULT_YEARLY_VARIANT_ID)
	);
}

/**
 * Variant id for a billing interval.
 * Monthly must be distinct from yearly so a monthly checkout never opens the yearly product.
 */
export function getLemonSqueezyVariantIdForInterval(
	interval: BillingInterval,
): string | null {
	if (interval === 'yearly') {
		return getLemonSqueezyYearlyVariantId();
	}
	const monthly = getLemonSqueezyMonthlyVariantId();
	const yearly = getLemonSqueezyYearlyVariantId();
	if (!monthly) return null;
	if (yearly && monthly === yearly) return null;
	return monthly;
}

/** True when a variant env is set but is a buy-link UUID, not an API id. */
export function lemonSqueezyVariantIdLooksLikeBuySlug(): boolean {
	const raw =
		process.env.LEMONSQUEEZY_YEARLY_VARIANT_ID?.trim() ||
		process.env.LEMONSQUEEZY_VARIANT_ID?.trim() ||
		process.env.LEMONSQUEEZY_MONTHLY_VARIANT_ID?.trim();
	if (!raw) return false;
	return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
		raw,
	);
}

function normalizePublicOrigin(raw: string): string {
	const normalized = raw.replace(/\/+$/, '');
	return normalized.includes('http') ? normalized : `https://${normalized}`;
}

/** Public app origin for checkout redirects and customer-facing links. */
export function getPublicAppUrl(): string {
	const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
	if (appUrl) return normalizePublicOrigin(appUrl);

	const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
	if (site) return normalizePublicOrigin(site);

	const vercel = process.env.VERCEL_URL?.trim();
	if (vercel) return `https://${vercel.replace(/\/+$/, '')}`;

	return 'http://localhost:3000';
}

export function getAppOrigin(): string {
	return getPublicAppUrl();
}

export function isLemonSqueezyApiConfigured(): boolean {
	return Boolean(getLemonSqueezyApiKey() && getLemonSqueezyStoreId());
}
