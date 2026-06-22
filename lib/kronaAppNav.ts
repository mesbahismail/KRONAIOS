import { DAILY_CHALLENGES_NAME } from '@/lib/challenges';

export const KRONA_APP_NAV_ITEMS = [
	{ path: '/', label: 'Home' },
	{ path: '/projects', label: 'Projects' },
	{ path: '/notes', label: 'Notes' },
	{ path: '/challenges', label: DAILY_CHALLENGES_NAME },
	{ path: '/performance', label: 'Performance' },
	{ path: '/routine', label: 'Routine' },
	{ path: '/reminders', label: 'Reminders' },
	{ path: '/settings', label: 'Settings' },
	{ path: '/help', label: 'Help' },
] as const;

/** Pages shown in the nav bar title switcher (excludes Home, Settings, Help). */
export const KRONA_PAGE_SWITCHER_ITEMS = KRONA_APP_NAV_ITEMS.filter(
	({ path }) => path !== '/' && path !== '/settings' && path !== '/help',
);
