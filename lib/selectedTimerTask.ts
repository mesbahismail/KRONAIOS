'use client';

import { useCallback, useEffect, useState } from 'react';

export const SELECTED_TASK_ID_KEY = 'krona:selectedTaskId';
export const SELECTED_TASK_NAME_KEY = 'krona:selectedTaskName';
export const SELECTED_TASK_PROJECT_ID_KEY = 'krona:selectedTaskProjectId';
export const SELECTED_TASK_CHANGED_EVENT = 'krona:selected-task-changed';

export type SelectedTimerTask = {
	taskId: string | null;
	taskName: string | null;
	projectId: string | null;
};

function readSelectedTimerTask(): SelectedTimerTask {
	try {
		const taskId = window.localStorage.getItem(SELECTED_TASK_ID_KEY);
		if (!taskId) {
			return { taskId: null, taskName: null, projectId: null };
		}
		return {
			taskId,
			taskName: window.localStorage.getItem(SELECTED_TASK_NAME_KEY),
			projectId: window.localStorage.getItem(SELECTED_TASK_PROJECT_ID_KEY),
		};
	} catch {
		return { taskId: null, taskName: null, projectId: null };
	}
}

export function persistSelectedTimerTask(
	taskId: string | null,
	taskName: string | null,
	projectId: string | null = null,
) {
	try {
		if (taskId) {
			window.localStorage.setItem(SELECTED_TASK_ID_KEY, taskId);
			if (taskName) {
				window.localStorage.setItem(SELECTED_TASK_NAME_KEY, taskName);
			} else {
				window.localStorage.removeItem(SELECTED_TASK_NAME_KEY);
			}
			if (projectId) {
				window.localStorage.setItem(SELECTED_TASK_PROJECT_ID_KEY, projectId);
			} else {
				window.localStorage.removeItem(SELECTED_TASK_PROJECT_ID_KEY);
			}
		} else {
			window.localStorage.removeItem(SELECTED_TASK_ID_KEY);
			window.localStorage.removeItem(SELECTED_TASK_NAME_KEY);
			window.localStorage.removeItem(SELECTED_TASK_PROJECT_ID_KEY);
		}
		window.dispatchEvent(new Event(SELECTED_TASK_CHANGED_EVENT));
	} catch {
		/* ignore */
	}
}

export function useSelectedTimerTask(): SelectedTimerTask {
	const [selected, setSelected] = useState<SelectedTimerTask>({
		taskId: null,
		taskName: null,
		projectId: null,
	});

	const refresh = useCallback(() => {
		setSelected(readSelectedTimerTask());
	}, []);

	useEffect(() => {
		refresh();
		window.addEventListener(SELECTED_TASK_CHANGED_EVENT, refresh);
		window.addEventListener('storage', refresh);
		return () => {
			window.removeEventListener(SELECTED_TASK_CHANGED_EVENT, refresh);
			window.removeEventListener('storage', refresh);
		};
	}, [refresh]);

	return selected;
}
