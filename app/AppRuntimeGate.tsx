'use client';

import * as React from 'react';
import AppRuntimeProviders from '@/app/AppRuntimeProviders';
import { supabase } from '@/lib/supabaseClient';

function clearTimerDocumentTitle() {
	if (typeof document === 'undefined') return;
	// Pomodoro sets titles like "26:59 · Work | Krona - Home".
	if (/\d+:\d+\s*·/.test(document.title)) {
		document.title = 'Krona';
	}
}

/**
 * Mounts the authenticated app runtime only while a session exists.
 * Server `enabled` drives the first paint on app routes; client session
 * covers sign-in on lightweight routes and the first paint after redirect.
 *
 * Always wrap with AppRuntimeProviders so flipping session/enabled never
 * remounts `children` (which would drop local form and page state).
 */
export default function AppRuntimeGate({
	enabled,
	children,
}: {
	enabled: boolean;
	children: React.ReactNode;
}) {
	const [sessionActive, setSessionActive] = React.useState(false);

	React.useEffect(() => {
		let cancelled = false;
		void supabase.auth.getSession().then(({ data }) => {
			if (cancelled) return;
			if (data.session?.user) setSessionActive(true);
		});
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((event, session) => {
			if (event === 'SIGNED_OUT' || !session?.user) {
				setSessionActive(false);
				clearTimerDocumentTitle();
				return;
			}
			// Keep runtime on for any authenticated session — including sign-in
			// that happens on /login or /signin before the next navigation.
			setSessionActive(true);
		});
		return () => {
			cancelled = true;
			subscription.unsubscribe();
		};
	}, []);

	const active = enabled || sessionActive;
	return (
		<AppRuntimeProviders active={active}>{children}</AppRuntimeProviders>
	);
}
