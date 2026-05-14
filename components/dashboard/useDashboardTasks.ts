'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { logEventSync } from '@/lib/telemetry';

export type DashboardTask = {
	id: string;
	name: string;
	project: string;
	totalTime: number;
	assignedSeconds?: number;
	priority?: 'low' | 'medium' | 'high';
	createdAt: Date;
};

type TaskRow = {
	id: string;
	name: string;
	assigned_seconds: number | null;
	total_time_seconds: number | null;
	priority: 'low' | 'medium' | 'high' | null;
	created_at: string;
	project_id: string | null;
};

export function useDashboardTasks({
	running,
	mode,
}: {
	running: boolean;
	mode: 'work' | 'break' | 'longBreak';
}) {
	const [tasks, setTasks] = useState<DashboardTask[]>([]);
	const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
	const [elapsedWorkTime, setElapsedWorkTime] = useState(0);
	const prevModeRef = useRef(mode);

	useEffect(() => {
		(async () => {
			try {
				const supabase = createClient();
				const { data: userRes } = await supabase.auth.getUser();
				if (!userRes.user) return;
				const { data, error } = await supabase
					.from('tasks')
					.select(
						'id,name,assigned_seconds,total_time_seconds,priority,created_at,project_id',
					)
					.order('created_at', { ascending: false });
				if (error) return;
				const mapped: DashboardTask[] = ((data as TaskRow[] | null) || []).map(
					(t) => ({
						id: t.id,
						name: t.name,
						project: t.project_id ? 'Project' : 'Unassigned',
						totalTime: Number(t.total_time_seconds || 0),
						assignedSeconds: t.assigned_seconds ?? undefined,
						priority: t.priority ?? undefined,
						createdAt: new Date(t.created_at),
					}),
				);
				setTasks(mapped);
			} catch {
				/* ignore */
			}
		})();
	}, []);

	useEffect(() => {
		if (running && mode === 'work' && selectedTaskId) {
			const interval = setInterval(() => {
				setElapsedWorkTime((prev) => prev + 1);
			}, 1000);
			return () => clearInterval(interval);
		}
	}, [running, mode, selectedTaskId]);

	useEffect(() => {
		if (!running && elapsedWorkTime > 0 && selectedTaskId) {
			setTasks((prev) =>
				prev.map((task) =>
					task.id === selectedTaskId
						? { ...task, totalTime: task.totalTime + elapsedWorkTime }
						: task,
				),
			);
			setElapsedWorkTime(0);
		}
	}, [running, selectedTaskId, elapsedWorkTime]);

	useEffect(() => {
		const prevMode = prevModeRef.current;
		if (
			prevMode === 'work' &&
			mode !== 'work' &&
			elapsedWorkTime > 0 &&
			selectedTaskId
		) {
			setTasks((prev) =>
				prev.map((task) =>
					task.id === selectedTaskId
						? { ...task, totalTime: task.totalTime + elapsedWorkTime }
						: task,
				),
			);
			setElapsedWorkTime(0);
		}
		prevModeRef.current = mode;
	}, [mode, elapsedWorkTime, selectedTaskId]);

	useEffect(() => {
		try {
			const raw = window.localStorage.getItem('krona:selectedTaskId');
			if (raw) setSelectedTaskId(raw);
		} catch {
			/* ignore */
		}
	}, []);

	useEffect(() => {
		try {
			if (selectedTaskId) {
				window.localStorage.setItem('krona:selectedTaskId', selectedTaskId);
				logEventSync('task_select', { task_id: selectedTaskId });
			} else {
				window.localStorage.removeItem('krona:selectedTaskId');
			}
		} catch {
			/* ignore */
		}
	}, [selectedTaskId]);

	const sortedTasks = [...tasks].sort(
		(a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
	);

	const selectedTask = tasks.find((t) => t.id === selectedTaskId);

	return {
		tasks,
		sortedTasks,
		selectedTask,
		selectedTaskId,
		setSelectedTaskId,
	};
}
