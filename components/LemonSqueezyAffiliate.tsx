'use client';

import Script from 'next/script';
import { useServerInsertedHTML } from 'next/navigation';

/** Lemon Squeezy store slug for affiliate tracking (`krona.lemonsqueezy.com`). */
export const LEMON_SQUEEZY_AFFILIATE_STORE = 'krona';

const LEMON_AFFILIATE_CONFIG_SCRIPT = `window.lemonSqueezyAffiliateConfig = { store: "${LEMON_SQUEEZY_AFFILIATE_STORE}" };`;

/**
 * Site-wide Lemon Squeezy affiliate tracker.
 * Config is injected into the SSR HTML stream before affiliate.js loads.
 */
export default function LemonSqueezyAffiliate() {
	useServerInsertedHTML(() => (
		<script
			id="lemon-squeezy-affiliate-config"
			dangerouslySetInnerHTML={{ __html: LEMON_AFFILIATE_CONFIG_SCRIPT }}
		/>
	));

	return (
		<Script
			id="lemon-squeezy-affiliate"
			src="https://lmsqueezy.com/affiliate.js"
			strategy="afterInteractive"
		/>
	);
}
