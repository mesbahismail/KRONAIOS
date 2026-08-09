'use client';

import Script from 'next/script';

/** Apollo.io website tracker app ID. */
export const APOLLO_APP_ID = '6a7862199a59f5001c59fbc6';

declare global {
	interface Window {
		trackingFunctions?: {
			onLoad: (options: { appId: string }) => void;
		};
	}
}

/**
 * Site-wide Apollo.io website tracker (landing, auth, dashboard, etc.).
 * Loaded once from the root layout — do not duplicate on child pages.
 */
export default function ApolloTracker() {
	return (
		<Script id="apollo-website-tracker" strategy="afterInteractive">
			{`
				(function(){
					var n=Math.random().toString(36).substring(7);
					var o=document.createElement("script");
					o.src="https://assets.apollo.io/micro/website-tracker/tracker.iife.js?nocache="+n;
					o.async=true;
					o.defer=true;
					o.onload=function(){
						if(window.trackingFunctions&&window.trackingFunctions.onLoad){
							window.trackingFunctions.onLoad({appId:"${APOLLO_APP_ID}"});
						}
					};
					document.head.appendChild(o);
				})();
			`}
		</Script>
	);
}
