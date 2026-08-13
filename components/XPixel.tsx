'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';

import {
	X_LEAD_EVENT_ID,
	X_LEAD_PENDING_COOKIE,
	X_PIXEL_ID,
	trackXLeadConversion,
	wantsXLeadConversion,
} from '@/lib/analytics/x';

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
 * Fire X Lead on signup conversion (query, pending X cookie, or GA pending cookie),
 * including /complete-profile after Google sign-up from ads.
 */
function XLeadConversion() {
	const searchParams = useSearchParams();
	const pathname = usePathname();

	useEffect(() => {
		if (!wantsXLeadConversion()) return;
		trackXLeadConversion();
	}, [searchParams, pathname]);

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
					(function(){
						try {
							var pending = document.cookie.split(';').some(function(part){
								var bits = part.trim().split('=');
								return bits[0] === '${X_LEAD_PENDING_COOKIE}' && bits[1] === '1';
							});
							var fromQuery = /(?:^|[?&])ga_signup=1(?:&|$)/.test(location.search);
							if (!pending && !fromQuery) return;
							if (sessionStorage.getItem('krona_x_lead') === '1') return;
							twq('event','${X_LEAD_EVENT_ID}',{});
							sessionStorage.setItem('krona_x_lead','1');
							document.cookie = '${X_LEAD_PENDING_COOKIE}=; path=/; max-age=0';
							document.cookie = '${X_LEAD_PENDING_COOKIE}=; path=/; max-age=0; Domain=.getkrona.app';
						} catch (e) {}
					})();
				`}
			</Script>
			<XPixelPageViews />
			<XLeadConversion />
		</>
	);
}
