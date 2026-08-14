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
import { isPremiumAppPath } from '@/lib/premiumFeatures';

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

/** Primary bottom tabs on mobile (signed-in Pro). */
export const KRONA_MOBILE_BOTTOM_TABS: KronaMobileTabItem[] = [
	{ path: '/', label: 'Home', icon: Home },
	{ path: '/projects', label: 'Projects', icon: FolderKanban },
	{ path: '/notes', label: 'Notes', icon: FileText },
	{ path: '/challenges', label: 'Challenges', icon: Trophy },
];

/** Free-tier bottom tabs — Pro destinations stay behind Upgrade / subscribe. */
export const KRONA_MOBILE_FREE_BOTTOM_TABS: KronaMobileTabItem[] = [
	{ path: '/', label: 'Home', icon: Home },
	{ path: '/projects', label: 'Projects', icon: FolderKanban },
	{ path: '/reminders', label: 'Reminders', icon: Bell },
];

export const KRONA_MOBILE_MORE_TAB = {
	id: 'more',
	label: 'More',
	icon: LayoutGrid,
} as const;

/** Secondary destinations opened from the mobile “More” tab (Pro). */
export const KRONA_MOBILE_MORE_ITEMS: KronaMobileTabItem[] = [
	{ path: '/performance', label: 'Performance', icon: BarChart3 },
	{ path: '/routine', label: 'Routine', icon: Moon },
	{ path: '/reminders', label: 'Reminders', icon: Bell },
	{ path: '/settings', label: 'Settings', icon: Settings },
	{ path: '/help', label: 'Help', icon: HelpCircle },
];

export const KRONA_MOBILE_FREE_MORE_ITEMS: KronaMobileTabItem[] = [
	{ path: '/settings', label: 'Settings', icon: Settings },
	{ path: '/help', label: 'Help', icon: HelpCircle },
];

export function resolveMobileBottomTabs(hasProAccess: boolean): KronaMobileTabItem[] {
	return hasProAccess ? KRONA_MOBILE_BOTTOM_TABS : KRONA_MOBILE_FREE_BOTTOM_TABS;
}

export function resolveMobileMoreItems(hasProAccess: boolean): KronaMobileTabItem[] {
	return hasProAccess ? KRONA_MOBILE_MORE_ITEMS : KRONA_MOBILE_FREE_MORE_ITEMS;
}

export function isKronaMobileMorePath(
	pathname: string,
	hasProAccess = true,
): boolean {
	return resolveMobileMoreItems(hasProAccess).some(
		(item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
	);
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

export function resolvePageSwitcherItems(
	hasProAccess: boolean,
): KronaPageSwitcherItem[] {
	if (hasProAccess) return KRONA_PAGE_SWITCHER_ITEMS;
	return KRONA_PAGE_SWITCHER_ITEMS.filter(({ path }) => !isPremiumAppPath(path));
}
