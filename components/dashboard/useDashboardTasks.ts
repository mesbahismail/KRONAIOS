'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { logEventSync } from '@/lib/telemetry';
import { createReminderForTask, deleteRemindersForTask } from '@/lib/createTaskReminder';
import { notifyRemindersUpdated, notifyTasksUpdated } from '@/lib/kronaDataEvents';
import { persistSelectedTimerTask } from '@/lib/selectedTimerTask';
import { ensureDailyRoutineProject } from '@/lib/dailyRoutineTasks';
import { resetStaleRepeatableTasks } from '@/lib/repeatableTasks';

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
	repeatable: boolean;
};

type TaskRow = {
	id: string;
	name: string;
	time_assigned_minutes: number | null;
	total_time_worked_minutes: number | null;
	created_at: string;
	project_id: string | null;
	status: string | null;
	repeatable: boolean | null;
};

export type DashboardProject = { id: string; name: string };

export function useDashboardTasks() {
	const [tasks, setTasks] = useState<DashboardTask[]>([]);
	const [loading, setLoading] = useState(true);
	const [projects, setProjects] = useState<DashboardProject[]>([]);
	const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
	const [sortBy, setSortBy] = useState<TaskSortKey>('newest');
	const userIdRef = useRef<string | null>(null);
	const skipNextTasksUpdatedReloadRef = useRef(false);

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
				repeatable: Boolean(t.repeatable),
			})),
		[],
	);

	const reloadTasks = useCallback(async (options?: { skipRepeatableReset?: boolean }) => {
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setTasks([]);
				setProjects([]);
				return;
			}
			userIdRef.current = user.id;

			if (!options?.skipRepeatableReset) {
				await resetStaleRepeatableTasks(user.id);
			}

			const [{ data: projectRows }, { data: taskRows, error }] = await Promise.all([
				supabase.from('projects').select('id,name').eq('user_id', user.id),
				supabase
					.from('tasks')
					.select(
						'id,name,time_assigned_minutes,total_time_worked_minutes,created_at,project_id,status,repeatable',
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
		const onPageShow = (e: PageTransitionEvent) => {
			if (e.persisted) void reloadTasks();
		};
		const onTasksUpdated = () => {
			if (skipNextTasksUpdatedReloadRef.current) {
				skipNextTasksUpdatedReloadRef.current = false;
				return;
			}
			void reloadTasks();
		};
		window.addEventListener('focus', onFocus);
		window.addEventListener('pageshow', onPageShow);
		window.addEventListener('krona:tasks-updated', onTasksUpdated);
		return () => {
			window.removeEventListener('focus', onFocus);
			window.removeEventListener('pageshow', onPageShow);
			window.removeEventListener('krona:tasks-updated', onTasksUpdated);
		};
	}, [reloadTasks]);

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
				repeatable?: boolean;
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
					...(input.repeatable != null ? { repeatable: input.repeatable } : {}),
				})
				.eq('id', taskId)
				.eq('user_id', uid);
			if (error) return false;
			await reloadTasks();
			notifyTasksUpdated();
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
			try {
				await deleteRemindersForTask(uid, taskId);
			} catch {
				/* task already deleted; orphan reminder cleanup is best-effort */
			}
			setSelectedTaskId((prev) => (prev === taskId ? null : prev));
			await reloadTasks();
			notifyTasksUpdated();
			notifyRemindersUpdated();
			return true;
		},
		[reloadTasks],
	);

	const setTaskCompleted = useCallback(
		async (taskId: string, completed: boolean) => {
			const uid = userIdRef.current;
			if (!uid) return false;

			setTasks((prev) =>
				prev.map((task) =>
					task.id === taskId
						? { ...task, status: completed ? 'done' : 'pending' }
						: task,
				),
			);

			const { error } = await supabase
				.from('tasks')
				.update({ status: completed ? 'done' : 'pending' })
				.eq('id', taskId)
				.eq('user_id', uid);
			if (error) {
				await reloadTasks({ skipRepeatableReset: true });
				return false;
			}
			if (completed) {
				setSelectedTaskId((prev) => (prev === taskId ? null : prev));
			}
			skipNextTasksUpdatedReloadRef.current = true;
			await reloadTasks({ skipRepeatableReset: true });
			notifyTasksUpdated();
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
			repeatable?: boolean;
		}) => {
			const uid = userIdRef.current;
			if (!uid || !input.name.trim()) return null;
			const hasAssigned =
				input.assignedHours != null && input.assignedHours > 0;
			const hasDeadline = input.deadline != null;
			let projectId = input.projectId;
			if (input.repeatable && !projectId) {
				projectId = (await ensureDailyRoutineProject(uid)) ?? null;
				if (!projectId) return null;
			}
			const { data, error } = await supabase
				.from('tasks')
				.insert([
					{
						user_id: uid,
						project_id: projectId || null,
						name: input.name.trim(),
						time_assigned_minutes: hasAssigned
							? Math.round(input.assignedHours! * 60)
							: 0,
						deadline: hasDeadline ? input.deadline!.toISOString() : null,
						status: 'pending',
						schedule_mode: hasDeadline ? 'deadline' : 'manual',
						daily_goal_minutes: 0,
						reminder: hasDeadline,
						repeatable: Boolean(input.repeatable),
					},
				])
				.select('id')
				.single();
			if (error || !data?.id) return null;
			if (hasDeadline) {
				try {
					await createReminderForTask(
						uid,
						data.id as string,
						input.name.trim(),
						input.deadline!,
						projectId,
					);
				} catch {
					/* ignore */
				}
			}
			await reloadTasks();
			notifyTasksUpdated();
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
