'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { logEventSync } from '@/lib/telemetry';
import { persistSelectedTimerTask } from '@/lib/selectedTimerTask';
import { secondsToWorkedMinutes } from '@/lib/taskTime';
import { createReminderForTask } from '@/lib/createTaskReminder';

export type TaskSortKey = 'newest' | 'oldest' | 'name' | 'timeWorked';

export type DashboardTask = {
	id: string;
	name: string;
	projectId: string | null;
	project: string;
	totalTime: number;
	assignedSeconds?: number;
	createdAt: Date;
	status: string;
};

type TaskRow = {
	id: string;
	name: string;
	time_assigned_minutes: number | null;
	total_time_worked_minutes: number | null;
	created_at: string;
	project_id: string | null;
	status: string | null;
};

export type DashboardProject = { id: string; name: string };

export function useDashboardTasks({
	running,
	mode,
}: {
	running: boolean;
	mode: 'work' | 'break' | 'longBreak';
}) {
	const [tasks, setTasks] = useState<DashboardTask[]>([]);
	const [loading, setLoading] = useState(true);
	const [projects, setProjects] = useState<DashboardProject[]>([]);
	const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
	const [elapsedWorkTime, setElapsedWorkTime] = useState(0);
	const [sortBy, setSortBy] = useState<TaskSortKey>('newest');
	const prevModeRef = useRef(mode);
	const userIdRef = useRef<string | null>(null);

	const mapRows = useCallback(
		(rows: TaskRow[], projectMap: Map<string, string>) =>
			rows.map((t) => ({
				id: t.id,
				name: t.name,
				projectId: t.project_id,
				project: t.project_id
					? projectMap.get(t.project_id) || 'Project'
					: 'Unassigned',
				totalTime: Number(t.total_time_worked_minutes || 0) * 60,
				assignedSeconds:
					Number(t.time_assigned_minutes || 0) > 0
						? Number(t.time_assigned_minutes) * 60
						: undefined,
				createdAt: new Date(t.created_at),
				status: t.status || 'pending',
			})),
		[],
	);

	const reloadTasks = useCallback(async () => {
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setTasks([]);
				setProjects([]);
				return;
			}
			userIdRef.current = user.id;

			const [{ data: projectRows }, { data: taskRows, error }] = await Promise.all([
				supabase.from('projects').select('id,name').eq('user_id', user.id),
				supabase
					.from('tasks')
					.select(
						'id,name,time_assigned_minutes,total_time_worked_minutes,created_at,project_id,status',
					)
					.eq('user_id', user.id)
					.order('created_at', { ascending: false }),
			]);

			if (error) return;
			setProjects((projectRows || []).map((p) => ({ id: p.id, name: p.name })));
			const projectMap = new Map(
				(projectRows || []).map((p) => [p.id, p.name] as const),
			);
			setTasks(mapRows((taskRows as TaskRow[]) || [], projectMap));
		} catch {
			/* ignore */
		} finally {
			setLoading(false);
		}
	}, [mapRows]);

	useEffect(() => {
		void reloadTasks();
		const onFocus = () => void reloadTasks();
		const onTasksUpdated = () => void reloadTasks();
		window.addEventListener('focus', onFocus);
		window.addEventListener('krona:tasks-updated', onTasksUpdated);
		return () => {
			window.removeEventListener('focus', onFocus);
			window.removeEventListener('krona:tasks-updated', onTasksUpdated);
		};
	}, [reloadTasks]);

	const addTaskWorkedSeconds = useCallback(
		async (taskId: string, seconds: number): Promise<number | null> => {
			const uid = userIdRef.current;
			if (!uid || seconds <= 0) return null;
			const addedMinutes = secondsToWorkedMinutes(seconds);
			if (addedMinutes <= 0) return null;
			const { data: t } = await supabase
				.from('tasks')
				.select('id,total_time_worked_minutes')
				.eq('id', taskId)
				.eq('user_id', uid)
				.maybeSingle();
			if (!t) return null;
			const current = Number(t.total_time_worked_minutes || 0);
			const newTotalMinutes = current + addedMinutes;
			await supabase
				.from('tasks')
				.update({ total_time_worked_minutes: newTotalMinutes })
				.eq('id', taskId)
				.eq('user_id', uid);
			window.dispatchEvent(new Event('krona:tasks-updated'));
			return newTotalMinutes;
		},
		[],
	);

	useEffect(() => {
		if (running && mode === 'work' && selectedTaskId) {
			const interval = setInterval(() => {
				setElapsedWorkTime((prev) => prev + 1);
			}, 1000);
			return () => clearInterval(interval);
		}
	}, [running, mode, selectedTaskId]);

	const flushElapsedToTask = useCallback(
		async (taskId: string, seconds: number) => {
			if (seconds <= 0) return;
			const newTotalMinutes = await addTaskWorkedSeconds(taskId, seconds);
			if (newTotalMinutes == null) return;
			const totalSeconds = newTotalMinutes * 60;
			setTasks((prev) =>
				prev.map((task) =>
					task.id !== taskId ? task : { ...task, totalTime: totalSeconds },
				),
			);
		},
		[addTaskWorkedSeconds],
	);

	useEffect(() => {
		if (!running && elapsedWorkTime > 0 && selectedTaskId) {
			void flushElapsedToTask(selectedTaskId, elapsedWorkTime);
			setElapsedWorkTime(0);
		}
	}, [running, selectedTaskId, elapsedWorkTime, flushElapsedToTask]);

	useEffect(() => {
		const prevMode = prevModeRef.current;
		if (
			prevMode === 'work' &&
			mode !== 'work' &&
			elapsedWorkTime > 0 &&
			selectedTaskId
		) {
			void flushElapsedToTask(selectedTaskId, elapsedWorkTime);
			setElapsedWorkTime(0);
		}
		prevModeRef.current = mode;
	}, [mode, elapsedWorkTime, selectedTaskId, flushElapsedToTask]);

	useEffect(() => {
		try {
			const raw = window.localStorage.getItem('krona:selectedTaskId');
			if (raw) setSelectedTaskId(raw);
		} catch {
			/* ignore */
		}
	}, []);

	useEffect(() => {
		if (!selectedTaskId) return;
		const task = tasks.find((t) => t.id === selectedTaskId);
		if (task?.status === 'done') {
			setSelectedTaskId(null);
		}
	}, [tasks, selectedTaskId]);

	useEffect(() => {
		const task = selectedTaskId
			? tasks.find((t) => t.id === selectedTaskId)
			: undefined;
		persistSelectedTimerTask(selectedTaskId, task?.name ?? null);
		if (selectedTaskId) {
			logEventSync('task_select', { task_id: selectedTaskId });
		}
	}, [selectedTaskId, tasks]);

	const sortedTasks = useMemo(() => {
		const list = [...tasks];
		switch (sortBy) {
			case 'oldest':
				return list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
			case 'name':
				return list.sort((a, b) => a.name.localeCompare(b.name));
			case 'timeWorked':
				return list.sort((a, b) => b.totalTime - a.totalTime);
			case 'newest':
			default:
				return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
		}
	}, [tasks, sortBy]);

	const updateTask = useCallback(
		async (
			taskId: string,
			input: {
				name: string;
				projectId: string | null;
				assignedHours: number | null;
			},
		) => {
			const uid = userIdRef.current;
			if (!uid || !input.name.trim()) return false;
			const hasAssigned =
				input.assignedHours != null && input.assignedHours > 0;
			const { error } = await supabase
				.from('tasks')
				.update({
					name: input.name.trim(),
					project_id: input.projectId || null,
					time_assigned_minutes: hasAssigned
						? Math.round(input.assignedHours! * 60)
						: 0,
				})
				.eq('id', taskId)
				.eq('user_id', uid);
			if (error) return false;
			await reloadTasks();
			window.dispatchEvent(new Event('krona:tasks-updated'));
			return true;
		},
		[reloadTasks],
	);

	const deleteTask = useCallback(
		async (taskId: string) => {
			const uid = userIdRef.current;
			if (!uid) return false;
			const { error } = await supabase
				.from('tasks')
				.delete()
				.eq('id', taskId)
				.eq('user_id', uid);
			if (error) return false;
			setSelectedTaskId((prev) => (prev === taskId ? null : prev));
			await reloadTasks();
			window.dispatchEvent(new Event('krona:tasks-updated'));
			return true;
		},
		[reloadTasks],
	);

	const setTaskCompleted = useCallback(
		async (taskId: string, completed: boolean) => {
			const uid = userIdRef.current;
			if (!uid) return false;
			const { error } = await supabase
				.from('tasks')
				.update({ status: completed ? 'done' : 'pending' })
				.eq('id', taskId)
				.eq('user_id', uid);
			if (error) return false;
			if (completed) {
				setSelectedTaskId((prev) => (prev === taskId ? null : prev));
			}
			await reloadTasks();
			window.dispatchEvent(new Event('krona:tasks-updated'));
			return true;
		},
		[reloadTasks],
	);

	const createTask = useCallback(
		async (input: {
			name: string;
			projectId: string | null;
			assignedHours: number | null;
			deadline: Date | null;
			addToReminders: boolean;
		}) => {
			const uid = userIdRef.current;
			if (!uid || !input.name.trim()) return null;
			const hasAssigned =
				input.assignedHours != null && input.assignedHours > 0;
			const hasDeadline = input.deadline != null;
			const { data, error } = await supabase
				.from('tasks')
				.insert([
					{
						user_id: uid,
						project_id: input.projectId || null,
						name: input.name.trim(),
						time_assigned_minutes: hasAssigned
							? Math.round(input.assignedHours! * 60)
							: 0,
						deadline: hasDeadline ? input.deadline!.toISOString() : null,
						status: 'pending',
						schedule_mode: hasDeadline ? 'deadline' : 'manual',
						daily_goal_minutes: 0,
						reminder: input.addToReminders && hasDeadline,
					},
				])
				.select('id')
				.single();
			if (error || !data?.id) return null;
			if (input.addToReminders && hasDeadline) {
				try {
					await createReminderForTask(
						uid,
						input.name.trim(),
						input.deadline!,
					);
				} catch {
					/* ignore */
				}
			}
			await reloadTasks();
			window.dispatchEvent(new Event('krona:tasks-updated'));
			return data.id as string;
		},
		[reloadTasks],
	);

	const selectedTask = tasks.find((t) => t.id === selectedTaskId);

	return {
		tasks,
		loading,
		projects,
		sortedTasks,
		selectedTask,
		selectedTaskId,
		setSelectedTaskId,
		sortBy,
		setSortBy,
		createTask,
		updateTask,
		deleteTask,
		setTaskCompleted,
		reloadTasks,
	};
}

export function isDashboardTaskDone(status: string) {
	return status === 'done';
}
