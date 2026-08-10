'use client';

import Script from 'next/script';

/** Crisp chat website ID for Krona support widget. */
export const CRISP_WEBSITE_ID = 'a236a005-fd76-4ba2-9cbc-4a059bea557e';

declare global {
	interface Window {
		$crisp?: unknown[];
		CRISP_WEBSITE_ID?: string;
	}
}

/**
 * Site-wide Crisp chat (landing, auth, dashboard, subscribe, etc.).
 * Loaded once from the root layout — do not duplicate on child pages.
 */
export default function CrispChat() {
	return (
		<Script id="crisp-chat" strategy="afterInteractive">
			{`
				window.$crisp=[];
				window.CRISP_WEBSITE_ID="${CRISP_WEBSITE_ID}";
				(function(){
					d=document;
					s=d.createElement("script");
					s.src="https://client.crisp.chat/l.js";
					s.async=1;
					d.getElementsByTagName("head")[0].appendChild(s);
				})();
			`}
		</Script>
	);
}
