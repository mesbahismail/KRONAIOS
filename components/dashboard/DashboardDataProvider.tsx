'use client';

import * as React from 'react';
import type { DashboardBundle } from '@/lib/dashboard/loadDashboardData';
import type { DashboardProject, DashboardTask } from '@/components/dashboard/useDashboardTasks';
import type { NoteRow } from '@/lib/notes';
import type { DashboardReminderRow } from '@/lib/reminders';
import type { RoutineItem } from '@/lib/routine';
import type { DailyChallenge } from '@/lib/challenges';

export type DashboardDataKey =
	| 'all'
	| 'tasks'
	| 'notes'
	| 'reminders'
	| 'routine'
	| 'challenges';

type DashboardDataState = {
	userId: string | null;
	firstName: string | null;
	projects: DashboardProject[];
	tasks: DashboardTask[];
	notes: NoteRow[];
	reminders: DashboardReminderRow[];
	routine: RoutineItem[];
	challenges: DailyChallenge[];
	challengeProgress: number;
	tasksFinishedToday: number;
	loading: boolean;
	refetch: (key?: DashboardDataKey) => Promise<void>;
};

const DashboardDataContext = React.createContext<DashboardDataState | null>(null);

const FOCUS_REFETCH_DEBOUNCE_MS = 800;
let focusRefetchTimer: ReturnType<typeof setTimeout> | null = null;

export function useDashboardData(): DashboardDataState {
	const ctx = React.useContext(DashboardDataContext);
	if (!ctx) {
		throw new Error('useDashboardData must be used within DashboardDataProvider');
	}
	return ctx;
}

export function useDashboardDataOptional(): DashboardDataState | null {
	return React.useContext(DashboardDataContext);
}

export function DashboardDataProvider({ children }: { children: React.ReactNode }) {
	const [bundle, setBundle] = React.useState<DashboardBundle | null>(null);
	const [loading, setLoading] = React.useState(true);
	const loadingRef = React.useRef(false);
	const pendingRefetchRef = React.useRef(false);

	const applyBundle = React.useCallback((next: DashboardBundle) => {
		setBundle(next);
	}, []);

	const refetch = React.useCallback(async (_key: DashboardDataKey = 'all') => {
		if (loadingRef.current) {
			pendingRefetchRef.current = true;
			return;
		}
		loadingRef.current = true;
		try {
			const res = await fetch('/api/dashboard', { credentials: 'same-origin' });
			if (!res.ok) return;
			const data = (await res.json()) as DashboardBundle;
			applyBundle(data);
		} catch {
			/* ignore */
		} finally {
			loadingRef.current = false;
			setLoading(false);
			if (pendingRefetchRef.current) {
				pendingRefetchRef.current = false;
				void refetch(_key);
			}
		}
	}, [applyBundle]);

	React.useEffect(() => {
		void refetch('all');
	}, [refetch]);

	React.useEffect(() => {
		const scheduleRefetch = () => {
			if (focusRefetchTimer) clearTimeout(focusRefetchTimer);
			focusRefetchTimer = setTimeout(() => {
				focusRefetchTimer = null;
				void refetch('all');
			}, FOCUS_REFETCH_DEBOUNCE_MS);
		};

		const onTasksUpdated = () => void refetch('all');
		const onNotesUpdated = () => void refetch('all');
		const onRemindersUpdated = () => void refetch('all');
		const onRoutinesUpdated = () => void refetch('all');
		const onChallengesUpdated = () => void refetch('all');

		window.addEventListener('focus', scheduleRefetch);
		window.addEventListener('krona:tasks-updated', onTasksUpdated);
		window.addEventListener('krona:notes-updated', onNotesUpdated);
		window.addEventListener('krona:reminders-updated', onRemindersUpdated);
		window.addEventListener('krona:routines-updated', onRoutinesUpdated);
		window.addEventListener('krona:challenges-updated', onChallengesUpdated);

		return () => {
			if (focusRefetchTimer) clearTimeout(focusRefetchTimer);
			window.removeEventListener('focus', scheduleRefetch);
			window.removeEventListener('krona:tasks-updated', onTasksUpdated);
			window.removeEventListener('krona:notes-updated', onNotesUpdated);
			window.removeEventListener('krona:reminders-updated', onRemindersUpdated);
			window.removeEventListener('krona:routines-updated', onRoutinesUpdated);
			window.removeEventListener('krona:challenges-updated', onChallengesUpdated);
		};
	}, [refetch]);

	const value = React.useMemo<DashboardDataState>(
		() => ({
			userId: bundle?.userId ?? null,
			firstName: bundle?.firstName ?? null,
			projects: bundle?.projects ?? [],
			tasks: bundle?.tasks ?? [],
			notes: bundle?.notes ?? [],
			reminders: bundle?.reminders ?? [],
			routine: bundle?.routine ?? [],
			challenges: bundle?.challenges ?? [],
			challengeProgress: bundle?.challengeProgress ?? 0,
			tasksFinishedToday: bundle?.tasksFinishedToday ?? 0,
			loading,
			refetch,
		}),
		[bundle, loading, refetch],
	);

	return (
		<DashboardDataContext.Provider value={value}>{children}</DashboardDataContext.Provider>
	);
}
