import type { LucideIcon } from 'lucide-react';
import {
	BarChart3,
	Bell,
	FolderKanban,
	HelpCircle,
	Home,
	LayoutGrid,
	Settings,
	Trophy,
} from 'lucide-react';
import { DAILY_CHALLENGES_NAME } from '@/lib/challenges';
import { isPremiumAppPath } from '@/lib/premiumFeatures';

export const KRONA_APP_NAV_ITEMS = [
	{ path: '/', label: 'Home' },
	{ path: '/projects', label: 'Projects' },
	{ path: '/challenges', label: DAILY_CHALLENGES_NAME },
	{ path: '/performance', label: 'Performance' },
	{ path: '/reminders', label: 'Reminders' },
	{ path: '/settings', label: 'Settings' },
	{ path: '/help', label: 'Help' },
] as const;

export type KronaMobileTabItem = {
	path: string;
	label: string;
	icon: LucideIcon;
	/** True when free tier can see the destination but cannot open it. */
	locked?: boolean;
};

/** Primary bottom tabs on mobile. */
export const KRONA_MOBILE_BOTTOM_TABS: KronaMobileTabItem[] = [
	{ path: '/', label: 'Home', icon: Home },
	{ path: '/projects', label: 'Projects', icon: FolderKanban },
	{ path: '/challenges', label: 'Challenges', icon: Trophy },
	{ path: '/reminders', label: 'Reminders', icon: Bell },
];

export const KRONA_MOBILE_MORE_TAB = {
	id: 'more',
	label: 'More',
	icon: LayoutGrid,
} as const;

/** Secondary destinations opened from the mobile “More” tab. */
export const KRONA_MOBILE_MORE_ITEMS: KronaMobileTabItem[] = [
	{ path: '/performance', label: 'Performance', icon: BarChart3 },
	{ path: '/settings', label: 'Settings', icon: Settings },
	{ path: '/help', label: 'Help', icon: HelpCircle },
];

function withLockedNavFlag<T extends { path: string }>(
	items: T[],
	hasProAccess: boolean,
): Array<T & { locked?: boolean }> {
	return items.map((item) => ({
		...item,
		locked: !hasProAccess && isPremiumAppPath(item.path) ? true : undefined,
	}));
}

/** Full tab list; Pro paths are marked `locked` for free users. */
export function resolveMobileBottomTabs(hasProAccess: boolean): KronaMobileTabItem[] {
	return withLockedNavFlag(KRONA_MOBILE_BOTTOM_TABS, hasProAccess);
}

/** Full more list; Pro paths are marked `locked` for free users. */
export function resolveMobileMoreItems(hasProAccess: boolean): KronaMobileTabItem[] {
	return withLockedNavFlag(KRONA_MOBILE_MORE_ITEMS, hasProAccess);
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
	'/challenges': Trophy,
	'/performance': BarChart3,
	'/reminders': Bell,
};

export type KronaPageSwitcherItem = {
	path: string;
	label: string;
	icon: LucideIcon;
	/** True when free tier can see the destination but cannot open it. */
	locked?: boolean;
};

/** Pages shown in the nav bar title switcher (excludes Home, Settings, Help). */
export const KRONA_PAGE_SWITCHER_ITEMS: KronaPageSwitcherItem[] =
	KRONA_APP_NAV_ITEMS.filter(
		({ path }) => path !== '/' && path !== '/settings' && path !== '/help',
	).map(({ path, label }) => ({
		path,
		label,
		icon: KRONA_PAGE_NAV_ICONS[path] ?? FolderKanban,
	}));

/** Full switcher list; Pro paths are marked `locked` for free users. */
export function resolvePageSwitcherItems(
	hasProAccess: boolean,
): KronaPageSwitcherItem[] {
	return withLockedNavFlag(KRONA_PAGE_SWITCHER_ITEMS, hasProAccess);
}
