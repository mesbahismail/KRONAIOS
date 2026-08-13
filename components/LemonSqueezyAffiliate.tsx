import Script from 'next/script';

/** Lemon Squeezy store slug for affiliate tracking (`krona.lemonsqueezy.com`). */
export const LEMON_SQUEEZY_AFFILIATE_STORE = 'krona';

/**
 * Site-wide Lemon Squeezy affiliate tracker.
 * Config must be set before affiliate.js — loaded once from the root layout.
 */
export default function LemonSqueezyAffiliate() {
	return (
		<>
			<Script id="lemon-squeezy-affiliate-config" strategy="beforeInteractive">
				{`window.lemonSqueezyAffiliateConfig = { store: "${LEMON_SQUEEZY_AFFILIATE_STORE}" };`}
			</Script>
			<Script
				id="lemon-squeezy-affiliate"
				src="https://lmsqueezy.com/affiliate.js"
				strategy="afterInteractive"
			/>
		</>
	);
}
