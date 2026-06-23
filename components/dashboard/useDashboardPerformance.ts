'use client';

import * as React from 'react';
import { isTaskDone } from '@/lib/performanceMetrics';
import { localDateKey } from '@/lib/localDate';
import { supabase } from '@/lib/supabaseClient';
import { useDashboardDataOptional } from '@/components/dashboard/DashboardDataProvider';

type TaskRow = {
	status?: string | null;
	time_assigned_minutes?: number | null;
	total_time_worked_minutes?: number | null;
	updated_at?: string;
	created_at?: string;
};

async function fetchRecentTasks(
	userId: string,
	startIso: string,
	filterColumn: 'created_at' | 'updated_at' = 'created_at',
) {
	const { data, error } = await supabase
		.from('tasks')
		.select(
			'status, time_assigned_minutes, total_time_worked_minutes, created_at, updated_at',
		)
		.eq('user_id', userId)
		.gte(filterColumn, startIso);

	if (!error && data) return data as TaskRow[];
	return [];
}

/** Tasks marked done with `updated_at` on the local calendar day. */
export function countTasksFinishedOnDay(tasks: TaskRow[], day: Date): number {
	const key = localDateKey(day);
	return tasks.filter((task) => {
		if (!isTaskDone(task)) return false;
		if (!task.updated_at) return false;
		return localDateKey(new Date(task.updated_at)) === key;
	}).length;
}

export function useTodayTasksFinished() {
	const dashboard = useDashboardDataOptional();
	const [tasksFinished, setTasksFinished] = React.useState(
		dashboard?.tasksFinishedToday ?? 0,
	);

	React.useEffect(() => {
		if (dashboard) {
			setTasksFinished(dashboard.tasksFinishedToday);
		}
	}, [dashboard?.tasksFinishedToday, dashboard]);

	React.useEffect(() => {
		if (dashboard) return;
		let cancelled = false;

		(async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (!user) {
					if (!cancelled) setTasksFinished(0);
					return;
				}

				const start = new Date();
				start.setHours(0, 0, 0, 0);
				const rows = await fetchRecentTasks(
					user.id,
					start.toISOString(),
					'updated_at',
				);

				if (!cancelled) {
					setTasksFinished(countTasksFinishedOnDay(rows, new Date()));
				}
			} catch {
				if (!cancelled) setTasksFinished(0);
			}
		})();

		const onTasksUpdated = () => {
			void (async () => {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (!user) return;
				const start = new Date();
				start.setHours(0, 0, 0, 0);
				const rows = await fetchRecentTasks(
					user.id,
					start.toISOString(),
					'updated_at',
				);
				if (!cancelled) setTasksFinished(countTasksFinishedOnDay(rows, new Date()));
			})();
		};

		window.addEventListener('krona:tasks-updated', onTasksUpdated);
		return () => {
			cancelled = true;
			window.removeEventListener('krona:tasks-updated', onTasksUpdated);
		};
	}, [dashboard]);

	return tasksFinished;
}
