'use client';

import * as React from 'react';
import {
	fetchUserRoutineRows,
	getRoutineRowsForDay,
	mapDbRowsToRoutineItems,
} from '@/lib/routineDb';
import { supabase } from '@/lib/supabaseClient';
import type { RoutineItem } from '@/lib/routine';
import { useDashboardDataOptional } from '@/components/dashboard/DashboardDataProvider';

export function useDashboardRoutine() {
	const dashboard = useDashboardDataOptional();
	const [localRoutine, setLocalRoutine] = React.useState<RoutineItem[]>([]);
	const [localLoading, setLocalLoading] = React.useState(true);
	const routine = dashboard ? dashboard.routine : localRoutine;
	const loading = dashboard ? dashboard.loading : localLoading;

	const loadRoutine = React.useCallback(async () => {
		if (dashboard) return;
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setLocalRoutine([]);
				return;
			}

			const rows = await fetchUserRoutineRows(user.id);
			if (rows.length === 0) {
				setLocalRoutine([]);
				return;
			}

			const dow = new Date().getDay();
			setLocalRoutine(mapDbRowsToRoutineItems(getRoutineRowsForDay(rows, dow)));
		} catch {
			setLocalRoutine([]);
		} finally {
			setLocalLoading(false);
		}
	}, [dashboard]);

	React.useEffect(() => {
		if (dashboard) return;
		void loadRoutine();
	}, [loadRoutine, dashboard]);

	React.useEffect(() => {
		if (dashboard) return;
		const onRefresh = () => {
			void loadRoutine();
		};
		window.addEventListener('krona:routines-updated', onRefresh);
		return () => window.removeEventListener('krona:routines-updated', onRefresh);
	}, [loadRoutine, dashboard]);

	return { routine, loading };
}
