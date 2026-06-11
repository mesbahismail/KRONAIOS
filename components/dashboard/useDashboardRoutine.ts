'use client';

import * as React from 'react';
import {
	fetchUserRoutineRows,
	getRoutineRowsForDay,
	mapDbRowsToRoutineItems,
} from '@/lib/routineDb';
import { supabase } from '@/lib/supabaseClient';
import type { RoutineItem } from '@/lib/routine';

export function useDashboardRoutine() {
	const [routine, setRoutine] = React.useState<RoutineItem[]>([]);
	const [loading, setLoading] = React.useState(true);

	const loadRoutine = React.useCallback(async () => {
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
	}, []);

	React.useEffect(() => {
		void loadRoutine();
	}, [loadRoutine]);

	React.useEffect(() => {
		const onRefresh = () => {
			void loadRoutine();
		};
		window.addEventListener('krona:routines-updated', onRefresh);
		return () => window.removeEventListener('krona:routines-updated', onRefresh);
	}, [loadRoutine]);

	return { routine, loading };
}
