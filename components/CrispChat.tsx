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

function crispPush(...args: unknown[]) {
	if (typeof window === 'undefined') return;
	window.$crisp = window.$crisp || [];
	window.$crisp.push(args);
}

/**
 * Marketing landing is `/` for logged-out visitors (`/landing` redirects there).
 * Help is `/help`. Never show on the signed-in dashboard at `/`.
 */
function useCrispAllowed(pathname: string | null): boolean {
	const [allowed, setAllowed] = React.useState(false);

	React.useEffect(() => {
		if (!pathname) {
			setAllowed(false);
			return;
		}

		if (pathname === '/help' || pathname.startsWith('/help/')) {
			setAllowed(true);
			return;
		}

		if (pathname === '/landing' || pathname.startsWith('/landing/')) {
			setAllowed(true);
			return;
		}

		// Logged-out landing lives at `/` inside MarketingThemeShell.
		if (pathname === '/') {
			const check = () =>
				setAllowed(Boolean(document.querySelector('.krona-marketing')));
			check();
			// Children may paint a tick later than this layout effect.
			const id = window.requestAnimationFrame(check);
			return () => window.cancelAnimationFrame(id);
		}

		setAllowed(false);
	}, [pathname]);

	return allowed;
}

/**
 * Crisp chat — Help and marketing Landing only.
 * Mounted from the root layout; visibility follows the pathname.
 */
export default function CrispChat() {
	const pathname = usePathname();
	const allowed = useCrispAllowed(pathname);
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
