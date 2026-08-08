'use client';

/**
 * GA4 / gtag helpers for Krona.
 * Keep event names in sync with GA4 / Google Ads conversion setup.
 */

export const GA_MEASUREMENT_ID = 'G-ZRQX3P735L';

/** Query flag set after confirmed signup (auth callback / OAuth). */
export const GA_SIGNUP_CONVERSION_PARAM = 'ga_signup';

const SIGNUP_CONVERSION_STORAGE_KEY = 'krona_ga_signup_conversion';

declare global {
	interface Window {
		dataLayer?: unknown[];
		gtag?: (...args: unknown[]) => void;
	}
}

export type TrackSignupConversionOptions = {
	/** Called after the event is queued (or if already tracked / gtag missing). */
	onDone?: () => void;
};

function alreadyTrackedSignup(): boolean {
	try {
		return sessionStorage.getItem(SIGNUP_CONVERSION_STORAGE_KEY) === '1';
	} catch {
		return false;
	}
}

function markSignupTracked() {
	try {
		sessionStorage.setItem(SIGNUP_CONVERSION_STORAGE_KEY, '1');
	} catch {
		// ignore
	}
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
 * Fire Google Ads / GA4 signup conversion: `conversion_event_signup`.
 *
 * Call only after Supabase `signUp` (or auth callback) has confirmed account
 * creation. Deduped once per browser session.
 *
 * Uses `transport_type: 'beacon'` so client navigations do not drop the hit.
 */
export function trackSignupConversion(
	source: string = 'signup',
	options: TrackSignupConversionOptions = {},
): boolean {
	if (typeof window === 'undefined') {
		options.onDone?.();
		return false;
	}

	let finished = false;
	const finish = () => {
		if (finished) return;
		finished = true;
		options.onDone?.();
	};

	if (alreadyTrackedSignup()) {
		finish();
		return false;
	}

	const queueEvent = (): boolean => {
		if (typeof window.gtag !== 'function') return false;

		const params: Record<string, unknown> = {
			send_to: GA_MEASUREMENT_ID,
			event_source: source,
			// Beacon survives SPA navigations right after signup.
			transport_type: 'beacon',
		};
		if (wantsGaDebug()) {
			params.debug_mode = true;
		}

		window.gtag('event', 'conversion_event_signup', params);
		markSignupTracked();
		return true;
	};

	if (queueEvent()) {
		// Let the dataLayer push flush before route change.
		window.setTimeout(finish, 0);
		return true;
	}

	// gtag may still be loading (Script strategy=afterInteractive)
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
