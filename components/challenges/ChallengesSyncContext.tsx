'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
	aggregateProgressPercent,
	ensureRepeatDailyFocusChallenge,
	ensureRepeatDailyRestChallenge,
	fetchDailyChallenges,
	getTodayChallenges,
	syncDailyChallengeProgress,
	type DailyChallenge,
} from '@/lib/challenges';

type ReloadOptions = {
	fetchOnly?: boolean;
};

type ChallengesSyncState = {
	challenges: DailyChallenge[];
	progress: number;
	loading: boolean;
	reload: (options?: ReloadOptions) => Promise<void>;
};

const ChallengesSyncContext = React.createContext<ChallengesSyncState | null>(null);

/** Work Free flushes many short sessions — debounce harder than tasks events. */
const EVENT_REFETCH_DEBOUNCE_MS = 450;

let syncPromise: Promise<void> | null = null;

async function syncChallengesOnce(userId: string): Promise<void> {
	if (syncPromise) return syncPromise;
	syncPromise = Promise.all([
		syncDailyChallengeProgress(undefined, { userId }),
		ensureRepeatDailyFocusChallenge({ userId }),
		ensureRepeatDailyRestChallenge({ userId }),
	])
		.then(() => undefined)
		.finally(() => {
			syncPromise = null;
		});
	return syncPromise;
}

async function fetchChallengesForUser(userId: string): Promise<DailyChallenge[]> {
	return fetchDailyChallenges({ userId });
}

export function useChallengesSync(): ChallengesSyncState {
	const ctx = React.useContext(ChallengesSyncContext);
	if (!ctx) {
		throw new Error('useChallengesSync must be used within ChallengesSyncProvider');
	}
	return ctx;
}

export function useChallengesSyncOptional(): ChallengesSyncState | null {
	return React.useContext(ChallengesSyncContext);
}

export function ChallengesSyncProvider({ children }: { children: React.ReactNode }) {
	const [challenges, setChallenges] = React.useState<DailyChallenge[]>([]);
	const [loading, setLoading] = React.useState(true);
	const userIdRef = React.useRef<string | null>(null);
	const reloadDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
	const initialLoadDoneRef = React.useRef(false);

	const reload = React.useCallback(async (options?: ReloadOptions) => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			userIdRef.current = null;
			setChallenges([]);
			setLoading(false);
			return;
		}
		userIdRef.current = user.id;

		const fetchOnly = Boolean(options?.fetchOnly);
		const isInitial = !initialLoadDoneRef.current;

		// First paint: read challenges immediately so the dashboard isn't stuck
		// behind focus/rest session merges added with Work Free.
		if (isInitial || fetchOnly) {
			setChallenges(await fetchChallengesForUser(user.id));
			setLoading(false);
			initialLoadDoneRef.current = true;
		}

		if (fetchOnly) return;

		await syncChallengesOnce(user.id);
		setChallenges(await fetchChallengesForUser(user.id));
		setLoading(false);
		initialLoadDoneRef.current = true;
	}, []);

	React.useEffect(() => {
		void reload();
	}, [reload]);

	React.useEffect(() => {
		const onChallengesUpdated = () => {
			void reload({ fetchOnly: true });
		};
		const onTasksOrSessionsUpdated = () => {
			if (reloadDebounceRef.current) {
				clearTimeout(reloadDebounceRef.current);
			}
			reloadDebounceRef.current = setTimeout(() => {
				reloadDebounceRef.current = null;
				void reload();
			}, EVENT_REFETCH_DEBOUNCE_MS);
		};

		const onTasksOrSessionsUpdatedImmediate = () => {
			if (reloadDebounceRef.current) {
				clearTimeout(reloadDebounceRef.current);
				reloadDebounceRef.current = null;
			}
			void reload();
		};

		window.addEventListener('krona:tasks-updated', onTasksOrSessionsUpdated);
		window.addEventListener(
			'krona:challenges-sync-now',
			onTasksOrSessionsUpdatedImmediate,
		);
		window.addEventListener('krona:sessions-updated', onTasksOrSessionsUpdated);
		window.addEventListener('krona:challenges-updated', onChallengesUpdated);
		return () => {
			if (reloadDebounceRef.current) {
				clearTimeout(reloadDebounceRef.current);
			}
			window.removeEventListener('krona:tasks-updated', onTasksOrSessionsUpdated);
			window.removeEventListener(
				'krona:challenges-sync-now',
				onTasksOrSessionsUpdatedImmediate,
			);
			window.removeEventListener('krona:sessions-updated', onTasksOrSessionsUpdated);
			window.removeEventListener('krona:challenges-updated', onChallengesUpdated);
		};
	}, [reload]);

	const todayChallenges = React.useMemo(
		() => getTodayChallenges(challenges),
		[challenges],
	);

	const value = React.useMemo(
		() => ({
			challenges: todayChallenges,
			progress: aggregateProgressPercent(todayChallenges),
			loading,
			reload,
		}),
		[todayChallenges, loading, reload],
	);

	return (
		<ChallengesSyncContext.Provider value={value}>{children}</ChallengesSyncContext.Provider>
	);
}
