'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';

/** Google Analytics measurement ID (gtag). */
export const GA_MEASUREMENT_ID = 'G-ZRQX3P735L';

declare global {
	interface Window {
		dataLayer?: unknown[];
		gtag?: (...args: unknown[]) => void;
	}
}

function GaPageViews() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		if (typeof window.gtag !== 'function') return;
		const query = searchParams?.toString();
		const pagePath = query ? `${pathname}?${query}` : pathname;
		window.gtag('config', GA_MEASUREMENT_ID, {
			page_path: pagePath,
		});
	}, [pathname, searchParams]);

	return null;
}

/**
 * Loads Google Analytics on all pages (landing, sign-in/up, dashboard, etc.).
 * Use `window.gtag('event', name, params)` for custom events.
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
					gtag('config', '${GA_MEASUREMENT_ID}');
				`}
			</Script>
			<GaPageViews />
		</>
	);
}
