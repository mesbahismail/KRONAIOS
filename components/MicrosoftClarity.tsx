'use client';

import Script from 'next/script';

/** Microsoft Clarity project ID for Krona session recordings / heatmaps. */
export const CLARITY_PROJECT_ID = 'xz8zy9fle3';

declare global {
	interface Window {
		clarity?: (...args: unknown[]) => void;
	}
}

/**
 * Site-wide Microsoft Clarity (landing, auth, dashboard, subscribe, etc.).
 * Loaded once from the root layout — do not duplicate on child pages.
 */
export default function MicrosoftClarity() {
	return (
		<Script id="microsoft-clarity" strategy="afterInteractive">
			{`
				(function(c,l,a,r,i,t,y){
					c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
					t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
					y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
				})(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");
			`}
		</Script>
	);
}
