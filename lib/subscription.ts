export type SubscriptionStatus =
	| 'inactive'
	| 'trialing'
	| 'active'
	| 'past_due'
	| 'cancelled'
	| 'expired'
	| 'paused';

export type UserSubscriptionRow = {
	user_id: string;
	status: SubscriptionStatus;
	trial_ends_at: string | null;
	current_period_end: string | null;
	ends_at: string | null;
	lemon_subscription_id: string | null;
	portal_url: string | null;
};

export function subscriptionBypassEnabled(): boolean {
	return process.env.SUBSCRIPTION_BYPASS === 'true';
}

function periodStillValid(
	endIso: string | null | undefined,
	nowMs: number,
): boolean {
	if (!endIso) return true;
	const end = new Date(endIso).getTime();
	return Number.isFinite(end) && end > nowMs;
}

export type SubscriptionAccessFields = Pick<
	UserSubscriptionRow,
	'status' | 'trial_ends_at' | 'current_period_end' | 'ends_at'
>;

/** Whether the user may use the app (trial or paid period). */
export function hasAppAccess(
	sub: SubscriptionAccessFields | null | undefined,
): boolean {
	if (subscriptionBypassEnabled()) return true;
	if (!sub) return false;

	const nowMs = Date.now();
	const periodEnd =
		sub.trial_ends_at ?? sub.current_period_end ?? sub.ends_at;

	if (sub.status === 'trialing' || sub.status === 'active') {
		return periodStillValid(periodEnd, nowMs);
	}

	if (sub.status === 'cancelled' || sub.status === 'past_due') {
		return periodStillValid(periodEnd, nowMs);
	}

	return false;
}

export function mapLemonSubscriptionStatus(
	lemonStatus: string,
): SubscriptionStatus {
	switch (lemonStatus) {
		case 'on_trial':
			return 'trialing';
		case 'active':
			return 'active';
		case 'paused':
			return 'paused';
		case 'past_due':
		case 'unpaid':
			return 'past_due';
		case 'cancelled':
			return 'cancelled';
		case 'expired':
			return 'expired';
		default:
			return 'inactive';
	}
}

import { LEMON_CHECKOUT_BUY_SLUG } from '@/lib/lemonsqueezyConfig';

export const DEFAULT_CHECKOUT_URL = `https://krona.lemonsqueezy.com/checkout/buy/${LEMON_CHECKOUT_BUY_SLUG}`;

/** Query flag used after Lemon Squeezy redirect while the webhook activates access. */
export const POST_CHECKOUT_QUERY = 'checkout=success';

export function getPostCheckoutRedirectUrl(appOrigin: string): string {
	return new URL(`/?${POST_CHECKOUT_QUERY}`, appOrigin).toString();
}

export function isPostCheckoutReturn(pathname: string, search: string): boolean {
	return pathname === '/' && new URLSearchParams(search).get('checkout') === 'success';
}

export function buildCheckoutUrl(options: {
	userId: string;
	email?: string | null;
	appOrigin: string;
}): string {
	const base =
		process.env.NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL?.trim() ||
		DEFAULT_CHECKOUT_URL;
	const url = new URL(base);
	url.searchParams.set('checkout[custom][user_id]', options.userId);
	if (options.email) {
		url.searchParams.set('checkout[email]', options.email);
	}
	url.searchParams.set(
		'checkout[redirect_url]',
		getPostCheckoutRedirectUrl(options.appOrigin),
	);
	return url.toString();
}
