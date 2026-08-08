'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Script from 'next/script';

/** Google Analytics measurement ID (gtag) — must match the KRONA web stream. */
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

function trackPageview(pagePath: string) {
	if (typeof window.gtag !== 'function') return;
	window.gtag('event', 'page_view', {
		page_path: pagePath,
		page_location: window.location.href,
		page_title: document.title,
		send_to: GA_MEASUREMENT_ID,
	});
}

/**
 * Google Ads / GA4 signup conversion.
 * Event name must match the conversion tag: `conversion_event_signup`.
 * Deduped per browser session so form submit + email confirm don't double-count.
 */
export function trackSignupConversion(source: string = 'signup'): boolean {
	if (typeof window === 'undefined') return false;
	try {
		if (sessionStorage.getItem(SIGNUP_CONVERSION_STORAGE_KEY) === '1') {
			return false;
		}
	} catch {
		// sessionStorage may be unavailable; still attempt the event once.
	}

	const fire = () => {
		if (typeof window.gtag !== 'function') return false;
		window.gtag('event', 'conversion_event_signup', {
			event_source: source,
		});
		try {
			sessionStorage.setItem(SIGNUP_CONVERSION_STORAGE_KEY, '1');
		} catch {
			// ignore
		}
		return true;
	};

	if (fire()) return true;

	// gtag may still be loading (afterInteractive)
	let attempts = 0;
	const id = window.setInterval(() => {
		attempts += 1;
		if (fire() || attempts >= 25) window.clearInterval(id);
	}, 100);
	return true;
}

function GaPageViews() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		const query = searchParams?.toString();
		const pagePath = query ? `${pathname}?${query}` : pathname;

		// Retry briefly until gtag.js has loaded (afterInteractive).
		let attempts = 0;
		const id = window.setInterval(() => {
			attempts += 1;
			if (typeof window.gtag === 'function') {
				trackPageview(pagePath);
				window.clearInterval(id);
			} else if (attempts >= 20) {
				window.clearInterval(id);
			}
		}, 100);

		return () => window.clearInterval(id);
	}, [pathname, searchParams]);

	return null;
}

/** Fires signup conversion when auth callback redirects with ?ga_signup=1. */
function GaSignupConversion() {
	const searchParams = useSearchParams();
	const pathname = usePathname();
	const router = useRouter();

	useEffect(() => {
		if (searchParams.get(GA_SIGNUP_CONVERSION_PARAM) !== '1') return;

		trackSignupConversion('auth_callback');

		const url = new URL(window.location.href);
		url.searchParams.delete(GA_SIGNUP_CONVERSION_PARAM);
		const next = url.pathname + (url.search ? url.search : '');
		router.replace(next, { scroll: false });
	}, [searchParams, pathname, router]);

	return null;
}

/**
 * Site-wide Google Analytics (landing, sign-in/up, dashboard, subscribe, etc.).
 * Loaded once from the root layout — do not duplicate on child pages.
 */
export default function GoogleAnalytics() {
	return (
		<>
			<Script
				src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
				strategy="afterInteractive"
			/>
			<Script id="google-analytics" strategy="afterInteractive">
				{`
					window.dataLayer = window.dataLayer || [];
					function gtag(){dataLayer.push(arguments);}
					window.gtag = gtag;
					gtag('js', new Date());
					gtag('config', '${GA_MEASUREMENT_ID}', { send_page_view: false });
				`}
			</Script>
			<GaPageViews />
			<GaSignupConversion />
		</>
	);
}
