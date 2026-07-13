'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { KRONA_APP_NAV_ITEMS } from '@/lib/kronaAppNav';

function modeShortLabel(mode: 'work' | 'break' | 'longBreak') {
	if (mode === 'work') return 'Work';
	if (mode === 'break') return 'Short rest';
	return 'Long rest';
}

const EXTRA_PAGE_TITLES: Record<string, string> = {
	'/landing': 'Welcome',
	'/login': 'Log in',
	'/signin': 'Sign in',
	'/subscribe': 'Upgrade',
	'/billing/success': 'Billing',
	'/subscribe/success': 'Billing',
	'/complete-profile': 'Complete profile',
	'/account': 'Account',
	'/profile': 'Profile',
	'/password': 'Password',
	'/timer': 'Timer',
	'/about': 'About',
	'/contact': 'Contact',
	'/privacy': 'Privacy Policy',
	'/terms': 'Terms of Service',
	'/refund': 'Refund Policy',
};

function pageLabelForPath(pathname: string): string | null {
	if (!pathname || pathname === '/') return 'Home';

	const navMatch = KRONA_APP_NAV_ITEMS.find(
		(item) =>
			item.path !== '/' &&
			(pathname === item.path || pathname.startsWith(`${item.path}/`)),
	);
	if (navMatch) return navMatch.label;

	if (pathname.startsWith('/signin')) return 'Sign in';
	if (pathname.startsWith('/login')) return 'Log in';
	if (pathname.startsWith('/subscribe')) return 'Upgrade';
	if (pathname.startsWith('/billing')) return 'Billing';

	for (const [path, label] of Object.entries(EXTRA_PAGE_TITLES)) {
		if (pathname === path || pathname.startsWith(`${path}/`)) return label;
	}

	return null;
}

function kronaDocumentTitle(pathname: string): string {
	const label = pageLabelForPath(pathname);
	return label ? `Krona - ${label}` : 'Krona';
}

/** Sets the browser tab title from the current page; shows the timer while running. */
export default function DocumentTitleTimer() {
	const pathname = usePathname() || '/';
	const { remaining, running, format, mode } = usePomodoroTimer();

	React.useEffect(() => {
		const pageTitle = kronaDocumentTitle(pathname);
		if (running) {
			document.title = `${format(remaining)} · ${modeShortLabel(mode)} | ${pageTitle}`;
		} else {
			document.title = pageTitle;
		}
		return () => {
			document.title = pageTitle;
		};
	}, [pathname, remaining, running, format, mode]);

	return null;
}
