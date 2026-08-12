'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';

/** X (Twitter) Pixel ID for Krona ads / conversion tracking. */
export const X_PIXEL_ID = 'qaf02';

declare global {
	interface Window {
		twq?: ((...args: unknown[]) => void) & {
			exe?: (...args: unknown[]) => void;
			queue?: unknown[];
			version?: string;
		};
	}
}

function trackPageView() {
	if (typeof window.twq !== 'function') return;
	window.twq('event', 'PageView');
}

function XPixelPageViews() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		// Re-fire PageView on client navigations once twq is ready.
		let attempts = 0;
		const id = window.setInterval(() => {
			attempts += 1;
			if (typeof window.twq === 'function') {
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

/**
 * Site-wide X conversion tracking base code.
 * Loaded once from the root layout — do not duplicate on child pages.
 */
export default function XPixel() {
	return (
		<>
			<Script id="x-pixel" strategy="afterInteractive">
				{`
					!function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
					},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
					a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
					twq('config','${X_PIXEL_ID}');
				`}
			</Script>
			<XPixelPageViews />
		</>
	);
}
