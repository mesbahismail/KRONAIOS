import { isAdminRole, type UserRole } from '@/lib/userRole';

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

function periodStillValid(
	endIso: string | null | undefined,
	nowMs: number,
): boolean {
	if (!endIso) return false;
	const end = new Date(endIso).getTime();
	return Number.isFinite(end) && end > nowMs;
}

export type SubscriptionAccessFields = Pick<
	UserSubscriptionRow,
	'status' | 'trial_ends_at' | 'current_period_end' | 'ends_at'
>;

export type AccessBlockReason =
	| 'none'
	| 'no_subscription'
	| 'trial_expired'
	| 'payment_required'
	| 'subscription_ended';

/** Cancelled while still in the free trial — no first payment; premium ends immediately. */
export function isCancelledDuringTrial(
	sub: SubscriptionAccessFields | null | undefined,
	nowMs = Date.now(),
): boolean {
	if (!sub || sub.status !== 'cancelled') return false;
	return periodStillValid(sub.trial_ends_at, nowMs);
}

/** Why a signed-in user cannot use the app (for subscribe page + middleware). */
export function getAccessBlockReason(
	sub: SubscriptionAccessFields | null | undefined,
	nowMs = Date.now(),
): AccessBlockReason {
	if (!sub || sub.status === 'inactive') {
		return 'no_subscription';
	}

	if (sub.status === 'past_due') {
		return 'payment_required';
	}

	if (sub.status === 'expired' || sub.status === 'paused') {
		return 'subscription_ended';
	}

	if (sub.status === 'trialing') {
		if (!periodStillValid(sub.trial_ends_at, nowMs)) {
			return 'trial_expired';
		}
		return 'none';
	}

	if (sub.status === 'active') {
		const periodEnd = sub.current_period_end ?? sub.trial_ends_at;
		if (!periodStillValid(periodEnd, nowMs)) {
			return 'payment_required';
		}
		return 'none';
	}

	if (sub.status === 'cancelled') {
		if (isCancelledDuringTrial(sub, nowMs)) {
			return 'subscription_ended';
		}
		const periodEnd = sub.ends_at ?? sub.current_period_end;
		if (!periodStillValid(periodEnd, nowMs)) {
			return 'subscription_ended';
		}
		return 'none';
	}

	return 'no_subscription';
}

/** Whether the user may use the app (admin, active trial, or paid period). */
export function hasAppAccess(
	sub: SubscriptionAccessFields | null | undefined,
	role?: UserRole | string | null,
): boolean {
	// Prefer email allowlist via callers of userHasAppAccess / userIsAdmin.
	// DB role alone is no longer enough after allowlist removal.
	if (isAdminRole(role)) return true;
	return getAccessBlockReason(sub) === 'none';
}

export function accessBlockReasonLabel(reason: AccessBlockReason): string {
	switch (reason) {
		case 'trial_expired':
			return 'Your free trial has ended';
		case 'payment_required':
			return 'Payment required';
		case 'subscription_ended':
			return 'Subscription ended';
		case 'no_subscription':
			return 'Subscription required';
		default:
			return '';
	}
}

export function mapLemonSubscriptionStatus(
	lemonStatus: string,
): SubscriptionStatus {
	switch (lemonStatus) {
		case 'on_trial':
			return 'trialing';
		case 'active':
		case 'paid':
			// Invoice payloads use `paid`; subscription payloads use `active`.
			return 'active';
		case 'paused':
			return 'paused';
		case 'past_due':
		case 'unpaid':
		case 'pending':
			return 'past_due';
		case 'cancelled':
		case 'void':
		case 'refunded':
			return 'cancelled';
		case 'expired':
			return 'expired';
		default:
			return 'inactive';
	}
}

import { getPublicAppUrl, LEMON_CHECKOUT_BUY_SLUG } from '@/lib/lemonsqueezyConfig';

export const DEFAULT_CHECKOUT_URL = `https://krona.lemonsqueezy.com/checkout/buy/${LEMON_CHECKOUT_BUY_SLUG}`;

/** Lemon Squeezy redirect target after checkout. */
export const BILLING_SUCCESS_PATH = '/billing/success';

/** Legacy query flag on `/` (redirects to billing success). */
export const POST_CHECKOUT_QUERY = 'checkout=success';

export const DASHBOARD_UPGRADE_SUCCESS_URL = '/dashboard?upgrade=success';

export function getPostCheckoutRedirectUrl(appOrigin?: string): string {
	const origin = appOrigin ?? getPublicAppUrl();
	return new URL(BILLING_SUCCESS_PATH, origin).toString();
}

export function isBillingSuccessPath(pathname: string): boolean {
	return (
		pathname === BILLING_SUCCESS_PATH ||
		pathname.startsWith(`${BILLING_SUCCESS_PATH}/`)
	);
}

export function isPostCheckoutReturn(pathname: string, search: string): boolean {
	if (isBillingSuccessPath(pathname)) return true;
	return (
		pathname === '/' &&
		new URLSearchParams(search).get('checkout') === 'success'
	);
}

export function buildCheckoutUrl(options: {
	userId: string;
	email?: string | null;
	appOrigin: string;
	/**
	 * Static share links put params in a client-editable URL. Never put
	 * `user_id` there — entitlement must resolve from Lemon email instead.
	 */
	includeCustomUserId?: boolean;
}): string {
	const publicCheckout = process.env.NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL?.trim();
	const base =
		publicCheckout && publicCheckout.includes(LEMON_CHECKOUT_BUY_SLUG)
			? publicCheckout
			: DEFAULT_CHECKOUT_URL;
	const url = new URL(base);
	if (options.includeCustomUserId) {
		url.searchParams.set('checkout[custom][user_id]', options.userId);
	}
	if (options.email) {
		url.searchParams.set('checkout[email]', options.email);
	}
	url.searchParams.set(
		'checkout[redirect_url]',
		getPostCheckoutRedirectUrl(options.appOrigin),
	);
	// Note: redirect_url on share links is not reliably honored by Lemon Squeezy.
	// Prefer createCheckout() via /api/subscription/checkout for post-purchase redirect.
	return url.toString();
}
