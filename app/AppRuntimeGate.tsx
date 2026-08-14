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
 * Server `enabled` drives the first paint and route changes; auth events
 * override it so sign-in on lightweight routes still activates the runtime,
 * and logout tears it down immediately.
 */
export default function AppRuntimeGate({
	enabled,
	children,
}: {
	enabled: boolean;
	children: React.ReactNode;
}) {
	const [active, setActive] = React.useState(enabled);

	React.useEffect(() => {
		setActive(enabled);
	}, [enabled]);

	React.useEffect(() => {
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((event, session) => {
			if (event === 'SIGNED_OUT' || !session?.user) {
				setActive(false);
				clearTimerDocumentTitle();
				return;
			}
			if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
				// Always on once a session exists — do not reuse the SSR `enabled`
				// snapshot (false on /login and other lightweight routes).
				setActive(true);
			}
		});
		return () => subscription.unsubscribe();
	}, []);

	if (!active) return <>{children}</>;
	return <AppRuntimeProviders>{children}</AppRuntimeProviders>;
}
