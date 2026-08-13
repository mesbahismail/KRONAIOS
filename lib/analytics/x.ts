'use client';

/**
 * X (Twitter) Pixel conversion helpers for Krona.
 */

import { X_LEAD_PENDING_COOKIE } from '@/lib/onboarding';
import { hasPendingGaSignupCookie } from '@/lib/analytics/ga';
import { X_LEAD_EVENT_ID, X_PIXEL_ID } from '@/lib/analytics/x-constants';

export { X_LEAD_PENDING_COOKIE, X_LEAD_EVENT_ID, X_PIXEL_ID };

const LEAD_SESSION_KEY = 'krona_x_lead';

declare global {
	interface Window {
		__kronaUwtReady?: boolean;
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

/** True only after uwt.js loaded — the twq stub alone does not send events. */
export function isXPixelReady(): boolean {
	if (typeof window === 'undefined') return false;
	if (typeof window.twq !== 'function') return false;
	if (typeof window.twq.exe === 'function') return true;
	return window.__kronaUwtReady === true;
}

export function hasPendingXLeadCookie(): boolean {
	if (typeof document === 'undefined') return false;
	return document.cookie.split(';').some((part) => {
		const [name, value] = part.trim().split('=');
		return name === X_LEAD_PENDING_COOKIE && value === '1';
	});
}

export function clearPendingXLeadCookie() {
	if (typeof document === 'undefined') return;
	document.cookie = `${X_LEAD_PENDING_COOKIE}=; path=/; max-age=0`;
	document.cookie = `${X_LEAD_PENDING_COOKIE}=; path=/; max-age=0; Domain=.getkrona.app`;
}

export function wantsXLeadConversion(): boolean {
	try {
		if (new URLSearchParams(window.location.search).get('ga_signup') === '1') {
			return true;
		}
	} catch {
		// ignore
	}
	return hasPendingXLeadCookie() || hasPendingGaSignupCookie();
}

function alreadyTrackedLead(userId?: string): boolean {
	// Pending cookie means a prior attempt never confirmed uwt.js — retry.
	if (hasPendingXLeadCookie()) return false;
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
 * Fire X Lead conversion (`tw-qaf02-qaf07`) once uwt.js is actually loaded.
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
		clearPendingXLeadCookie();
		options.onDone?.();
	};
	const finishFail = () => {
		if (finished) return;
		finished = true;
		options.onFailed?.();
	};

	const fire = (): boolean => {
		if (!isXPixelReady() || typeof window.twq !== 'function') return false;
		try {
			const payload: Record<string, string> = {};
			if (options.userId) payload.conversion_id = options.userId;
			window.twq('event', X_LEAD_EVENT_ID, payload);
			return true;
		} catch {
			return false;
		}
	};

	if (fire()) {
		window.setTimeout(finishOk, 400);
		return true;
	}

	let attempts = 0;
	const id = window.setInterval(() => {
		attempts += 1;
		if (fire()) {
			window.clearInterval(id);
			window.setTimeout(finishOk, 400);
		} else if (attempts >= 80) {
			window.clearInterval(id);
			finishFail();
		}
	}, 100);

	return true;
}
