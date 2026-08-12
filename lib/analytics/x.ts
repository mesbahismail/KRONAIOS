'use client';

/**
 * X (Twitter) Pixel conversion helpers for Krona.
 */

export const X_PIXEL_ID = 'qaf02';

/** Lead event — fire on account signup / confirmed registration. */
export const X_LEAD_EVENT_ID = 'tw-qaf02-qaf07';

const LEAD_SESSION_KEY = 'krona_x_lead';

declare global {
	interface Window {
		twq?: ((...args: unknown[]) => void) & {
			exe?: (...args: unknown[]) => void;
			queue?: unknown[];
			version?: string;
		};
	}
}

function leadUserStorageKey(userId: string): string {
	return `krona_x_lead_${userId}`;
}

function alreadyTrackedLead(userId?: string): boolean {
	try {
		if (sessionStorage.getItem(LEAD_SESSION_KEY) === '1') return true;
		if (userId && localStorage.getItem(leadUserStorageKey(userId)) === '1') {
			return true;
		}
	} catch {
		// ignore
	}
	return false;
}

function markLeadTracked(userId?: string) {
	try {
		sessionStorage.setItem(LEAD_SESSION_KEY, '1');
		if (userId) {
			localStorage.setItem(leadUserStorageKey(userId), '1');
		}
	} catch {
		// ignore
	}
}

/**
 * Fire X Lead conversion (`tw-qaf02-qaf07`) once per signup session / user.
 * Safe to call from email signup and OAuth/email-confirm redirect.
 */
export function trackXLeadConversion(options: {
	userId?: string;
	onDone?: () => void;
	onFailed?: () => void;
} = {}): boolean {
	if (typeof window === 'undefined') {
		options.onFailed?.();
		return false;
	}

	if (alreadyTrackedLead(options.userId)) {
		options.onDone?.();
		return true;
	}

	let finished = false;
	const finishOk = () => {
		if (finished) return;
		finished = true;
		markLeadTracked(options.userId);
		options.onDone?.();
	};
	const finishFail = () => {
		if (finished) return;
		finished = true;
		options.onFailed?.();
	};

	let attempts = 0;
	const id = window.setInterval(() => {
		attempts += 1;
		if (typeof window.twq === 'function') {
			window.clearInterval(id);
			try {
				window.twq('event', X_LEAD_EVENT_ID, {});
				finishOk();
			} catch {
				finishFail();
			}
		} else if (attempts >= 40) {
			window.clearInterval(id);
			finishFail();
		}
	}, 100);

	return true;
}
