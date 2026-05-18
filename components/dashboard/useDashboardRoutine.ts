'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { RoutineItem } from '@/lib/routine';

export function useDashboardRoutine() {
	const [routine, setRoutine] = React.useState<RoutineItem[]>([]);
	const [loading, setLoading] = React.useState(true);

	React.useEffect(() => {
		let cancelled = false;

		(async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (!user) return;

				const dow = new Date().getDay();
				const { data } = await supabase
					.from('routine')
					.select('activity_name, activity_start_time, activity_end_time, day_of_week')
					.eq('user_id', user.id)
					.order('activity_start_time', { ascending: true });

				if (cancelled || !data || data.length === 0) return;

				const forDay = data.filter((r) => r.day_of_week === dow);
				const legacy = data.filter((r) => r.day_of_week === null);
				const rows = forDay.length ? forDay : legacy;

				setRoutine(
					rows.map((row) => ({
						time: row.activity_start_time.slice(0, 5),
						endTime: row.activity_end_time?.slice(0, 5),
						activity: row.activity_name,
					})),
				);
			} catch {
				/* ignore */
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	return { routine, loading };
}
