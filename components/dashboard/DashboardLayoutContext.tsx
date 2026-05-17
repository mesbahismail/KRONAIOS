'use client';

import * as React from 'react';
import {
	DASHBOARD_DRAG_MIME,
	loadDashboardLayout,
	saveDashboardLayout,
	swapWidgetPlacements,
	type DashboardLayoutState,
	type DashboardWidgetId,
} from '@/lib/dashboardLayout';

type DashboardLayoutContextValue = {
	layout: DashboardLayoutState;
	swapWidgets: (sourceId: DashboardWidgetId, targetId: DashboardWidgetId) => void;
	draggingId: DashboardWidgetId | null;
	setDraggingId: (id: DashboardWidgetId | null) => void;
};

const DashboardLayoutContext = React.createContext<DashboardLayoutContextValue | null>(
	null,
);

export function DashboardLayoutProvider({ children }: { children: React.ReactNode }) {
	const [layout, setLayout] = React.useState<DashboardLayoutState>(() =>
		loadDashboardLayout(),
	);
	const [draggingId, setDraggingId] = React.useState<DashboardWidgetId | null>(null);

	React.useEffect(() => {
		setLayout(loadDashboardLayout());
	}, []);

	const swapWidgets = React.useCallback(
		(sourceId: DashboardWidgetId, targetId: DashboardWidgetId) => {
			setLayout((prev) => {
				const next = swapWidgetPlacements(prev, sourceId, targetId);
				saveDashboardLayout(next);
				return next;
			});
		},
		[],
	);

	const value = React.useMemo(
		() => ({ layout, swapWidgets, draggingId, setDraggingId }),
		[layout, swapWidgets, draggingId],
	);

	return (
		<DashboardLayoutContext.Provider value={value}>
			{children}
		</DashboardLayoutContext.Provider>
	);
}

export function useDashboardLayout() {
	const ctx = React.useContext(DashboardLayoutContext);
	if (!ctx) {
		throw new Error('useDashboardLayout must be used within DashboardLayoutProvider');
	}
	return ctx;
}

export function useDashboardWidgetPlacement(id: DashboardWidgetId) {
	const { layout } = useDashboardLayout();
	return layout[id];
}
