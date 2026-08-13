'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';

import {
	GA_SIGNUP_CONVERSION_PARAM,
	hasPendingGaSignupCookie,
} from '@/lib/analytics/ga';

/** Meta (Facebook) Pixel ID for Krona ads / conversion tracking. */
export const META_PIXEL_ID = '1002358925960337';

declare global {
	interface Window {
		fbq?: (...args: unknown[]) => void;
		_fbq?: (...args: unknown[]) => void;
	}
}

function trackPageView() {
	if (typeof window.fbq !== 'function') return;
	window.fbq('track', 'PageView');
}

const META_REG_SESSION_KEY = 'krona_meta_complete_reg';

function alreadyTrackedCompleteRegistration(): boolean {
	try {
		return sessionStorage.getItem(META_REG_SESSION_KEY) === '1';
	} catch {
		return false;
	}
}

function markCompleteRegistrationTracked() {
	try {
		sessionStorage.setItem(META_REG_SESSION_KEY, '1');
	} catch {
		// ignore
	}
}

function trackCompleteRegistration(): boolean {
	if (typeof window.fbq !== 'function') return false;
	if (alreadyTrackedCompleteRegistration()) return true;
	window.fbq('track', 'CompleteRegistration');
	markCompleteRegistrationTracked();
	return true;
}

function MetaPixelPageViews() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		let attempts = 0;
		const id = window.setInterval(() => {
			attempts += 1;
			if (typeof window.fbq === 'function') {
				trackPageView();
				window.clearInterval(id);
			} else if (attempts >= 20) {
				window.clearInterval(id);
			}
		}, 100);

		return () => window.clearInterval(id);
	}, [pathname, searchParams]);

	return null;
}

function MetaSignupConversion() {
	const searchParams = useSearchParams();
	const pathname = usePathname();

	useEffect(() => {
		const fromQuery = searchParams.get(GA_SIGNUP_CONVERSION_PARAM) === '1';
		const fromCookie = hasPendingGaSignupCookie();
		if (!fromQuery && !fromCookie) return;

		let attempts = 0;
		const id = window.setInterval(() => {
			attempts += 1;
			if (trackCompleteRegistration()) {
				window.clearInterval(id);
			} else if (attempts >= 40) {
				window.clearInterval(id);
			}
		}, 100);

		return () => window.clearInterval(id);
	}, [searchParams, pathname]);

	return null;
}

/**
 * Site-wide Meta Pixel (landing, auth, dashboard, subscribe, etc.).
 * Loaded once from the root layout — do not duplicate on child pages.
 */
export default function MetaPixel() {
	return (
		<>
			<Script id="meta-pixel" strategy="afterInteractive">
				{`
					!function(f,b,e,v,n,t,s)
					{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
					n.callMethod.apply(n,arguments):n.queue.push(arguments)};
					if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
					n.queue=[];t=b.createElement(e);t.async=!0;
					t.src=v;s=b.getElementsByTagName(e)[0];
					s.parentNode.insertBefore(t,s)}(window, document,'script',
					'https://connect.facebook.net/en_US/fbevents.js');
					fbq('init', '${META_PIXEL_ID}');
				`}
			</Script>
			<noscript>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img
					height="1"
					width="1"
					style={{ display: 'none' }}
					src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
					alt=""
				/>
			</noscript>
			<MetaPixelPageViews />
			<MetaSignupConversion />
		</>
	);
}
