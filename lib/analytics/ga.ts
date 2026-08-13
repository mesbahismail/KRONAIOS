'use client';

/**
 * GA4 / gtag helpers for Krona.
 * Keep event names in sync with GA4 / Google Ads conversion setup.
 */

export const GA_MEASUREMENT_ID = 'G-ZRQX3P735L';

import {
	GA_SIGNUP_PENDING_COOKIE,
	GA_SIGNUP_PENDING_COOKIE_OPTIONS,
} from '@/lib/onboarding';

/** Query flag set after confirmed signup (auth callback / OAuth). */
export const GA_SIGNUP_CONVERSION_PARAM = 'ga_signup';

export {
	GA_SIGNUP_PENDING_COOKIE,
	GA_SIGNUP_PENDING_COOKIE_OPTIONS,
};

const SIGNUP_SESSION_KEY = 'krona_ga_sign_up';

declare global {
	interface Window {
		dataLayer?: unknown[];
		gtag?: (...args: unknown[]) => void;
	}
}

export type TrackSignupConversionOptions = {
	/** Dedupes across form + callback for the same account. */
	userId?: string;
	/** Called after the event is queued, or if already tracked. Not called if gtag never loads. */
	onDone?: () => void;
	/** Called when the hit could not be sent (gtag missing after wait). */
	onFailed?: () => void;
};

function signupUserStorageKey(userId: string): string {
	return `krona_ga_sign_up_${userId}`;
}

function alreadyTrackedSignup(userId?: string): boolean {
	try {
		if (sessionStorage.getItem(SIGNUP_SESSION_KEY) === '1') return true;
		if (userId && localStorage.getItem(signupUserStorageKey(userId)) === '1') {
			return true;
		}
	} catch {
		// ignore
	}
	return false;
}

function markSignupTracked(userId?: string) {
	try {
		sessionStorage.setItem(SIGNUP_SESSION_KEY, '1');
		if (userId) {
			localStorage.setItem(signupUserStorageKey(userId), '1');
		}
	} catch {
		// ignore
	}
}

export function hasPendingGaSignupCookie(): boolean {
	if (typeof document === 'undefined') return false;
	return document.cookie.split(';').some((part) => {
		const [name, value] = part.trim().split('=');
		return name === GA_SIGNUP_PENDING_COOKIE && value === '1';
	});
}

export function clearPendingGaSignupCookie() {
	if (typeof document === 'undefined') return;
	document.cookie = `${GA_SIGNUP_PENDING_COOKIE}=; path=/; max-age=0`;
	document.cookie = `${GA_SIGNUP_PENDING_COOKIE}=; path=/; max-age=0; Domain=.getkrona.app`;
}

function wantsGaDebug(): boolean {
	if (typeof window === 'undefined') return false;
	try {
		if (
			window.location.hostname === 'localhost' ||
			window.location.hostname === '127.0.0.1'
		) {
			return true;
		}
		return new URLSearchParams(window.location.search).get('ga_debug') === '1';
	} catch {
		return false;
	}
}

/**
 * Fire GA4 recommended signup event: `sign_up`.
 *
 * Call after account creation (email form) and/or when ?ga_signup=1 / pending
 * cookie is present (OAuth / email confirm). Deduped once per session / userId.
 */
export function trackSignupConversion(
	source: string = 'signup',
	options: TrackSignupConversionOptions = {},
): boolean {
	if (typeof window === 'undefined') {
		options.onFailed?.();
		return false;
	}

	let finished = false;
	const finishOk = () => {
		if (finished) return;
		finished = true;
		clearPendingGaSignupCookie();
		options.onDone?.();
	};
	const finishFail = () => {
		if (finished) return;
		finished = true;
		options.onFailed?.();
	};

	if (alreadyTrackedSignup(options.userId)) {
		clearPendingGaSignupCookie();
		finishOk();
		return false;
	}

	const queueEvent = (): boolean => {
		if (typeof window.gtag !== 'function') return false;

		const params: Record<string, unknown> = {
			send_to: GA_MEASUREMENT_ID,
			method: source,
			transport_type: 'beacon',
		};
		if (wantsGaDebug()) {
			params.debug_mode = true;
		}

		window.gtag('event', 'sign_up', params);
		markSignupTracked(options.userId);
		return true;
	};

	if (queueEvent()) {
		window.setTimeout(finishOk, 0);
		return true;
	}

	// gtag may still be loading (Script strategy=afterInteractive)
	let attempts = 0;
	const id = window.setInterval(() => {
		attempts += 1;
		if (queueEvent()) {
			window.clearInterval(id);
			window.setTimeout(finishOk, 0);
		} else if (attempts >= 50) {
			window.clearInterval(id);
			finishFail();
		}
	}, 100);

	return true;
}

export function trackPageview(pagePath: string) {
	if (typeof window.gtag !== 'function') return;
	const params: Record<string, unknown> = {
		page_path: pagePath,
		page_location: window.location.href,
		page_title: document.title,
		send_to: GA_MEASUREMENT_ID,
	};
	if (wantsGaDebug()) {
		params.debug_mode = true;
	}
	window.gtag('event', 'page_view', params);
}

export type TrackPurchaseInput = {
	transactionId: string;
	value: number;
	currency: string;
	itemId: string;
	itemName: string;
};

function purchaseStorageKey(transactionId: string): string {
	return `krona_ga_purchase_${transactionId}`;
}

function alreadyTrackedPurchase(transactionId: string): boolean {
	try {
		return localStorage.getItem(purchaseStorageKey(transactionId)) === '1';
	} catch {
		return false;
	}
}

function markPurchaseTracked(transactionId: string) {
	try {
		localStorage.setItem(purchaseStorageKey(transactionId), '1');
	} catch {
		// ignore
	}
}

/**
 * GA4 recommended ecommerce `purchase` event.
 * Fire only after Lemon confirms payment. Deduped by Lemon order id.
 */
export function trackPurchase(
	input: TrackPurchaseInput,
	options: { onDone?: () => void } = {},
): boolean {
	if (typeof window === 'undefined') {
		options.onDone?.();
		return false;
	}

	const transactionId = input.transactionId.trim();
	if (!transactionId || !(input.value > 0)) {
		options.onDone?.();
		return false;
	}

	let finished = false;
	const finish = () => {
		if (finished) return;
		finished = true;
		options.onDone?.();
	};

	if (alreadyTrackedPurchase(transactionId)) {
		finish();
		return false;
	}

	const queueEvent = (): boolean => {
		if (typeof window.gtag !== 'function') return false;

		const params: Record<string, unknown> = {
			send_to: GA_MEASUREMENT_ID,
			transaction_id: transactionId,
			value: input.value,
			currency: input.currency.toUpperCase(),
			items: [
				{
					item_id: input.itemId,
					item_name: input.itemName,
				},
			],
			transport_type: 'beacon',
		};
		if (wantsGaDebug()) {
			params.debug_mode = true;
		}

		window.gtag('event', 'purchase', params);
		markPurchaseTracked(transactionId);
		return true;
	};

	if (queueEvent()) {
		window.setTimeout(finish, 0);
		return true;
	}

	let attempts = 0;
	const id = window.setInterval(() => {
		attempts += 1;
		if (queueEvent()) {
			window.clearInterval(id);
			window.setTimeout(finish, 0);
		} else if (attempts >= 25) {
			window.clearInterval(id);
			finish();
		}
	}, 100);

	return true;
}
