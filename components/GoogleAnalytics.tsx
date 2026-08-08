'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import {
	GA_MEASUREMENT_ID,
	GA_SIGNUP_CONVERSION_PARAM,
	trackPageview,
	trackSignupConversion,
} from '@/lib/analytics/ga';

export { GA_MEASUREMENT_ID, GA_SIGNUP_CONVERSION_PARAM, trackSignupConversion };

function GaPageViews() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		const query = searchParams?.toString();
		const pagePath = query ? `${pathname}?${query}` : pathname;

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

		trackSignupConversion('auth_callback', {
			onDone: () => {
				const url = new URL(window.location.href);
				if (!url.searchParams.has(GA_SIGNUP_CONVERSION_PARAM)) return;
				url.searchParams.delete(GA_SIGNUP_CONVERSION_PARAM);
				const next = url.pathname + (url.search ? url.search : '');
				router.replace(next, { scroll: false });
			},
		});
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
