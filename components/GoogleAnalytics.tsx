'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';

/** Google Analytics measurement ID (gtag) — must match the KRONA web stream. */
export const GA_MEASUREMENT_ID = 'G-ZRQX3P735L';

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
		</>
	);
}
