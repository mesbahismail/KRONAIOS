import type { LucideIcon } from 'lucide-react';
import {
	BarChart3,
	Bell,
	FileText,
	FolderKanban,
	Moon,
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
