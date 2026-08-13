'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import {
	isXPixelReady,
	trackXLeadConversion,
	wantsXLeadConversion,
} from '@/lib/analytics/x';

function trackPageView() {
	if (!isXPixelReady() || typeof window.twq !== 'function') return false;
	window.twq('event', 'PageView');
	return true;
}

function XPixelPageViews() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		let attempts = 0;
		const id = window.setInterval(() => {
			attempts += 1;
			if (trackPageView()) {
				window.clearInterval(id);
			} else if (attempts >= 80) {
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
 * Page views + Lead conversion. Base uwt.js snippet lives in the root layout
 * (`beforeInteractive`) so it is not delayed by Suspense / useSearchParams.
 */
export default function XPixel() {
	return (
		<>
			<XPixelPageViews />
			<XLeadConversion />
		</>
	);
}
