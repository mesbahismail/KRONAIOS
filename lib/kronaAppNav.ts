import type { LucideIcon } from 'lucide-react';
import {
	BarChart3,
	Bell,
	FileText,
	FolderKanban,
	HelpCircle,
	Home,
	LayoutGrid,
	Moon,
	Settings,
	Trophy,
} from 'lucide-react';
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

export type KronaMobileTabItem = {
	path: string;
	label: string;
	icon: LucideIcon;
};

/** Primary bottom tabs on mobile (signed-in app). */
export const KRONA_MOBILE_BOTTOM_TABS: KronaMobileTabItem[] = [
	{ path: '/', label: 'Home', icon: Home },
	{ path: '/projects', label: 'Projects', icon: FolderKanban },
	{ path: '/notes', label: 'Notes', icon: FileText },
	{ path: '/challenges', label: 'Challenges', icon: Trophy },
];

export const KRONA_MOBILE_MORE_TAB = {
	id: 'more',
	label: 'More',
	icon: LayoutGrid,
} as const;

/** Secondary destinations opened from the mobile “More” tab. */
export const KRONA_MOBILE_MORE_ITEMS: KronaMobileTabItem[] = [
	{ path: '/performance', label: 'Performance', icon: BarChart3 },
	{ path: '/routine', label: 'Routine', icon: Moon },
	{ path: '/reminders', label: 'Reminders', icon: Bell },
	{ path: '/settings', label: 'Settings', icon: Settings },
	{ path: '/help', label: 'Help', icon: HelpCircle },
];

const KRONA_MOBILE_MORE_PATHS = new Set(
	KRONA_MOBILE_MORE_ITEMS.map((item) => item.path),
);

export function isKronaMobileMorePath(pathname: string): boolean {
	return KRONA_MOBILE_MORE_PATHS.has(pathname);
}

const HIDE_MOBILE_TAB_BAR_PREFIXES = [
	'/signin',
	'/auth',
	'/login',
	'/landing',
	'/subscribe',
	'/billing',
	'/complete-profile',
] as const;

export function shouldShowMobileAppTabBar(pathname: string): boolean {
	return !HIDE_MOBILE_TAB_BAR_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
	);
}

const KRONA_PAGE_NAV_ICONS: Record<string, LucideIcon> = {
	'/projects': FolderKanban,
	'/notes': FileText,
	'/challenges': Trophy,
	'/performance': BarChart3,
	'/routine': Moon,
	'/reminders': Bell,
};

export type KronaPageSwitcherItem = {
	path: string;
	label: string;
	icon: LucideIcon;
};

/** Pages shown in the nav bar title switcher (excludes Home, Settings, Help). */
export const KRONA_PAGE_SWITCHER_ITEMS: KronaPageSwitcherItem[] =
	KRONA_APP_NAV_ITEMS.filter(
		({ path }) => path !== '/' && path !== '/settings' && path !== '/help',
	).map(({ path, label }) => ({
		path,
		label,
		icon: KRONA_PAGE_NAV_ICONS[path] ?? FileText,
	}));
