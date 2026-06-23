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
	const [routine, setRoutine] = React.useState<RoutineItem[]>(dashboard?.routine ?? []);
	const [loading, setLoading] = React.useState(dashboard ? dashboard.loading : true);

	const loadRoutine = React.useCallback(async () => {
		if (dashboard) return;
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setRoutine([]);
				return;
			}

			const rows = await fetchUserRoutineRows(user.id);
			if (rows.length === 0) {
				setRoutine([]);
				return;
			}

			const dow = new Date().getDay();
			setRoutine(mapDbRowsToRoutineItems(getRoutineRowsForDay(rows, dow)));
		} catch {
			setRoutine([]);
		} finally {
			setLoading(false);
		}
	}, [dashboard]);

	React.useEffect(() => {
		if (!dashboard) return;
		setRoutine(dashboard.routine);
		setLoading(dashboard.loading);
	}, [dashboard?.routine, dashboard?.loading, dashboard]);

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
