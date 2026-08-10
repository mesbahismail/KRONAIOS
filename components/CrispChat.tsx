'use client';

import * as React from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

/** Crisp chat website ID for Krona support widget. */
export const CRISP_WEBSITE_ID = 'a236a005-fd76-4ba2-9cbc-4a059bea557e';

declare global {
	interface Window {
		$crisp?: unknown[];
		CRISP_WEBSITE_ID?: string;
	}
}

function isCrispAllowedPath(pathname: string | null): boolean {
	if (!pathname) return false;
	return (
		pathname === '/landing' ||
		pathname.startsWith('/landing/') ||
		pathname === '/help' ||
		pathname.startsWith('/help/')
	);
}

function crispPush(...args: unknown[]) {
	if (typeof window === 'undefined') return;
	window.$crisp = window.$crisp || [];
	window.$crisp.push(args);
}

/**
 * Crisp chat — Help and Landing only. Hidden on every other route.
 * Mounted from the root layout; visibility follows the pathname.
 */
export default function CrispChat() {
	const pathname = usePathname();
	const allowed = isCrispAllowedPath(pathname);
	const [hasLoaded, setHasLoaded] = React.useState(false);

	React.useEffect(() => {
		if (allowed) setHasLoaded(true);
	}, [allowed]);

	React.useEffect(() => {
		if (!hasLoaded && !allowed) return;
		if (allowed) {
			crispPush('do', 'chat:show');
		} else {
			crispPush('do', 'chat:close');
			crispPush('do', 'chat:hide');
		}
	}, [allowed, hasLoaded]);

	if (!allowed && !hasLoaded) return null;

	return (
		<Script id="crisp-chat" strategy="afterInteractive">
			{`
				window.$crisp=window.$crisp||[];
				window.CRISP_WEBSITE_ID="${CRISP_WEBSITE_ID}";
				(function(){
					if (document.getElementById('crisp-client-js')) return;
					var d=document;
					var s=d.createElement("script");
					s.id="crisp-client-js";
					s.src="https://client.crisp.chat/l.js";
					s.async=1;
					d.getElementsByTagName("head")[0].appendChild(s);
				})();
			`}
		</Script>
	);
}
