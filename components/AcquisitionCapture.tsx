'use client';

import * as React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import {
	ACQUISITION_COOKIE,
	ACQUISITION_COOKIE_MAX_AGE_SEC,
	kronaClientCookieSuffix,
	parseAcquisitionCookie,
	resolveAcquisitionSource,
	serializeAcquisitionCookie,
} from '@/lib/acquisition';

function readCookie(name: string): string | null {
	if (typeof document === 'undefined') return null;
	const match = document.cookie
		.split('; ')
		.find((row) => row.startsWith(`${name}=`));
	if (!match) return null;
	return decodeURIComponent(match.slice(name.length + 1));
}

function writeCookie(name: string, value: string, maxAgeSec: number) {
	document.cookie = `${name}=${encodeURIComponent(value)}${kronaClientCookieSuffix(maxAgeSec)}`;
}

/**
 * Captures first-touch UTMs / click ids / referrer into a durable cookie.
 * Mount once in the root layout (inside Suspense for useSearchParams).
 */
export default function AcquisitionCapture() {
	const searchParams = useSearchParams();
	const pathname = usePathname();

	React.useEffect(() => {
		try {
			const existing = parseAcquisitionCookie(readCookie(ACQUISITION_COOKIE));
			if (existing?.source && existing.source !== 'Direct') return;

			const attribution = resolveAcquisitionSource({
				utmSource: searchParams.get('utm_source'),
				utmMedium: searchParams.get('utm_medium'),
				utmCampaign: searchParams.get('utm_campaign'),
				utmContent: searchParams.get('utm_content'),
				utmTerm: searchParams.get('utm_term'),
				gclid: searchParams.get('gclid'),
				fbclid: searchParams.get('fbclid'),
				twclid: searchParams.get('twclid'),
				referrer: typeof document !== 'undefined' ? document.referrer || null : null,
				landingPath: pathname || '/',
			});

			// Don't overwrite a real ad/referral source with a later Direct hit.
			if (existing?.source && attribution.source === 'Direct') return;

			writeCookie(
				ACQUISITION_COOKIE,
				serializeAcquisitionCookie(attribution),
				ACQUISITION_COOKIE_MAX_AGE_SEC,
			);
		} catch {
			// Ignore cookie / SSR edge failures.
		}
	}, [pathname, searchParams]);

	return null;
}
