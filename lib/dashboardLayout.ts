export const DASHBOARD_WIDGET_IDS = [
	'tasks',
	'timer',
	'notes',
	'routine',
	'work-hours',
	'reminders',
	'performance',
] as const;

export type DashboardWidgetId = (typeof DASHBOARD_WIDGET_IDS)[number];

/** Hover label beside widget title when the header links to a full page. */
export const DASHBOARD_WIDGET_NAV_HINTS: Partial<Record<DashboardWidgetId, string>> = {
	tasks: 'All projects',
	notes: 'All notes',
	routine: 'View routine',
	reminders: 'All reminders',
	'work-hours': 'View performance',
	performance: 'All performance',
};

export function resolveDashboardWidgetNavHint(
	widgetId: DashboardWidgetId,
	href?: string,
	navHint?: string,
): string | undefined {
	if (!href) return undefined;
	return navHint ?? DASHBOARD_WIDGET_NAV_HINTS[widgetId] ?? 'View all';
}

export type DashboardWidgetPlacement = {
	gridColumn: { xs: string; md: string };
	gridRow: { md: string };
	order: { xs: number; md: 'unset' | number };
};

export type DashboardLayoutState = Record<DashboardWidgetId, DashboardWidgetPlacement>;

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayoutState = {
	tasks: {
		gridColumn: { xs: '1', md: '1' },
		gridRow: { md: '1 / 3' },
		order: { xs: 1, md: 'unset' },
	},
	timer: {
		gridColumn: { xs: '1', md: '2' },
		gridRow: { md: '1 / 3' },
		order: { xs: 2, md: 'unset' },
	},
	notes: {
		gridColumn: { xs: '1', md: '1' },
		gridRow: { md: '3' },
		order: { xs: 4, md: 'unset' },
	},
	routine: {
		gridColumn: { xs: '1', md: '3' },
		gridRow: { md: '1' },
		order: { xs: 3, md: 'unset' },
	},
	'work-hours': {
		gridColumn: { xs: '1', md: '2' },
		gridRow: { md: '3' },
		order: { xs: 5, md: 'unset' },
	},
	reminders: {
		gridColumn: { xs: '1', md: '3' },
		gridRow: { md: '2' },
		order: { xs: 6, md: 'unset' },
	},
	performance: {
		gridColumn: { xs: '1', md: '3' },
		gridRow: { md: '3' },
		order: { xs: 7, md: 'unset' },
	},
};

const STORAGE_KEY = 'krona-dashboard-widget-layout';

function isWidgetId(value: string): value is DashboardWidgetId {
	return (DASHBOARD_WIDGET_IDS as readonly string[]).includes(value);
}

export function loadDashboardLayout(): DashboardLayoutState {
	if (typeof window === 'undefined') return { ...DEFAULT_DASHBOARD_LAYOUT };
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return { ...DEFAULT_DASHBOARD_LAYOUT };
		const parsed = JSON.parse(raw) as Partial<DashboardLayoutState>;
		const next = { ...DEFAULT_DASHBOARD_LAYOUT };
		for (const id of DASHBOARD_WIDGET_IDS) {
			const placement = parsed[id];
			if (
				placement &&
				typeof placement === 'object' &&
				placement.gridColumn &&
				placement.gridRow &&
				placement.order
			) {
				next[id] = placement;
			}
		}
		return next;
	} catch {
		return { ...DEFAULT_DASHBOARD_LAYOUT };
	}
}

export function saveDashboardLayout(layout: DashboardLayoutState) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
	} catch {
		/* ignore quota */
	}
}

export function swapWidgetPlacements(
	layout: DashboardLayoutState,
	a: DashboardWidgetId,
	b: DashboardWidgetId,
): DashboardLayoutState {
	if (a === b) return layout;
	return {
		...layout,
		[a]: { ...layout[b] },
		[b]: { ...layout[a] },
	};
}

export function parseDragWidgetId(data: string): DashboardWidgetId | null {
	return isWidgetId(data) ? data : null;
}

export const DASHBOARD_DRAG_MIME = 'application/x-krona-widget-id';

export type DashboardWidgetSizeClass = 'tall' | 'compact';

export const WIDGET_SIZE_CLASS: Record<DashboardWidgetId, DashboardWidgetSizeClass> = {
	tasks: 'tall',
	timer: 'tall',
	notes: 'compact',
	routine: 'compact',
	'work-hours': 'compact',
	reminders: 'compact',
	performance: 'compact',
};

export function canSwapWidgets(
	a: DashboardWidgetId,
	b: DashboardWidgetId,
): boolean {
	if (a === b) return false;
	return WIDGET_SIZE_CLASS[a] === WIDGET_SIZE_CLASS[b];
}

