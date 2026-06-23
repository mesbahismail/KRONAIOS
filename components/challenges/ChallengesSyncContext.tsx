'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import {
	aggregateProgressPercent,
	ensureRepeatDailyFocusChallenge,
	fetchDailyChallenges,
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

const EVENT_REFETCH_DEBOUNCE_MS = 800;

let syncPromise: Promise<void> | null = null;

async function syncChallengesOnce(userId: string): Promise<void> {
	if (syncPromise) return syncPromise;
	syncPromise = Promise.all([
		syncDailyChallengeProgress(undefined, { userId }),
		ensureRepeatDailyFocusChallenge({ userId }),
	])
		.then(() => undefined)
		.finally(() => {
			syncPromise = null;
		});
	return syncPromise;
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

		const rows = await fetchDailyChallenges({ userId: user.id });
		setChallenges(rows);
		setLoading(false);

		if (options?.fetchOnly) return;

		void (async () => {
			await syncChallengesOnce(user.id);
			setChallenges(await fetchDailyChallenges({ userId: user.id }));
		})();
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

		window.addEventListener('krona:tasks-updated', onTasksOrSessionsUpdated);
		window.addEventListener('krona:sessions-updated', onTasksOrSessionsUpdated);
		window.addEventListener('krona:challenges-updated', onChallengesUpdated);
		return () => {
			if (reloadDebounceRef.current) {
				clearTimeout(reloadDebounceRef.current);
			}
			window.removeEventListener('krona:tasks-updated', onTasksOrSessionsUpdated);
			window.removeEventListener('krona:sessions-updated', onTasksOrSessionsUpdated);
			window.removeEventListener('krona:challenges-updated', onChallengesUpdated);
		};
	}, [reload]);

	const value = React.useMemo(
		() => ({
			challenges,
			progress: aggregateProgressPercent(challenges),
			loading,
			reload,
		}),
		[challenges, loading, reload],
	);

	return (
		<ChallengesSyncContext.Provider value={value}>{children}</ChallengesSyncContext.Provider>
	);
}
