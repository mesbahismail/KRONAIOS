'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
	fetchUserRoutineRows,
	getRoutineRowsForDay,
	mapDbRowsToRoutineItems,
} from '@/lib/routineDb';
import { getRoutineTimeState } from '@/lib/routine';
import { localDateKey } from '@/lib/localDate';
import {
	KRONA_TASK_STATUS_CHANGED,
	type TaskStatusChangedDetail,
} from '@/lib/kronaDataEvents';
import { hydrateNotificationPreferencesFromDb } from '@/lib/notificationPreferences';
import {
	playNotificationSound,
	primeNotificationAudio,
} from '@/lib/notificationSound';
import { showKronaToast } from '@/lib/kronaToast';
import { reminderDueIso } from '@/lib/reminders';

const POLL_MS = 20_000;

function crossedDue(dueMs: number, lastCheckMs: number, nowMs: number): boolean {
	return Number.isFinite(dueMs) && lastCheckMs < dueMs && nowMs >= dueMs;
}

/**
 * Background alerts: reminder due, deadline due, routine block start, task complete.
 */
export default function NotificationAlerts() {
	const lastCheckRef = React.useRef<number>(Date.now());
	const routineItemKeyRef = React.useRef<string | null>(null);
	const routineReadyRef = React.useRef(false);
	const firedKeysRef = React.useRef<Set<string>>(new Set());

	React.useEffect(() => {
		void hydrateNotificationPreferencesFromDb();

		const prime = () => primeNotificationAudio();
		window.addEventListener('pointerdown', prime, { once: true });
		window.addEventListener('keydown', prime, { once: true });

		const onTaskStatusChanged = (event: Event) => {
			const detail = (event as CustomEvent<TaskStatusChangedDetail>).detail;
			if (detail?.status !== 'done' || !detail.taskId) return;
			playNotificationSound('taskComplete');
		};
		window.addEventListener(KRONA_TASK_STATUS_CHANGED, onTaskStatusChanged);

		return () => {
			window.removeEventListener('pointerdown', prime);
			window.removeEventListener('keydown', prime);
			window.removeEventListener(KRONA_TASK_STATUS_CHANGED, onTaskStatusChanged);
		};
	}, []);

	React.useEffect(() => {
		let cancelled = false;

		const tick = async () => {
			if (cancelled || document.visibilityState === 'hidden') return;

			const now = Date.now();
			const lastCheck = lastCheckRef.current;

			try {
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user || cancelled) return;

				const [{ data: reminderRows }, { data: taskRows }, routineRows] =
					await Promise.all([
						supabase
							.from('reminders')
							.select('id, name, due_date, date_created, type')
							.eq('user_id', user.id)
							.limit(200),
						supabase
							.from('tasks')
							.select('id, name, deadline, status')
							.eq('user_id', user.id)
							.not('deadline', 'is', null)
							.neq('status', 'done')
							.limit(200),
						fetchUserRoutineRows(user.id, supabase),
					]);

				if (cancelled) return;

				for (const row of reminderRows || []) {
					const dueIso = reminderDueIso(row);
					const dueMs = Date.parse(dueIso);
					const key = `reminder:${row.id}:${dueIso}`;
					if (firedKeysRef.current.has(key)) continue;
					if (!crossedDue(dueMs, lastCheck, now)) continue;
					firedKeysRef.current.add(key);
					playNotificationSound('reminder');
					showKronaToast(`Reminder: ${row.name || 'Upcoming'}`);
				}

				for (const row of taskRows || []) {
					if (!row.deadline) continue;
					const dueMs = Date.parse(row.deadline);
					const key = `deadline:${row.id}:${row.deadline}`;
					if (firedKeysRef.current.has(key)) continue;
					if (!crossedDue(dueMs, lastCheck, now)) continue;
					firedKeysRef.current.add(key);
					playNotificationSound('deadline');
					showKronaToast(`Deadline: ${row.name || 'Task due'}`);
				}

				const dayKey = new Date().getDay();
				const items = mapDbRowsToRoutineItems(
					getRoutineRowsForDay(routineRows, dayKey),
				);
				const state = getRoutineTimeState(items, new Date());
				const currentKey = state.currentItem
					? `${localDateKey(new Date())}:${state.currentItem.activity}:${state.currentItem.time}`
					: null;

				if (!routineReadyRef.current) {
					routineItemKeyRef.current = currentKey;
					routineReadyRef.current = true;
				} else if (currentKey && currentKey !== routineItemKeyRef.current) {
					routineItemKeyRef.current = currentKey;
					const label = state.currentItem?.activity || 'Routine';
					playNotificationSound('routine');
					showKronaToast(`Routine: ${label}`);
				} else {
					routineItemKeyRef.current = currentKey;
				}
			} catch {
				/* ignore */
			} finally {
				lastCheckRef.current = now;
			}
		};

		void tick();
		const interval = window.setInterval(() => void tick(), POLL_MS);
		const onVisible = () => {
			if (document.visibilityState === 'visible') void tick();
		};
		document.addEventListener('visibilitychange', onVisible);

		return () => {
			cancelled = true;
			window.clearInterval(interval);
			document.removeEventListener('visibilitychange', onVisible);
		};
	}, []);

	return null;
}
