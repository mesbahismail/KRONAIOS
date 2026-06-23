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

type ChallengesSyncState = {
	challenges: DailyChallenge[];
	progress: number;
	loading: boolean;
	reload: () => Promise<void>;
};

const ChallengesSyncContext = React.createContext<ChallengesSyncState | null>(null);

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

	const reload = React.useCallback(async () => {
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

		await syncChallengesOnce(user.id);
		setChallenges(await fetchDailyChallenges({ userId: user.id }));
	}, []);

	React.useEffect(() => {
		void reload();
	}, [reload]);

	React.useEffect(() => {
		const onRefresh = () => void reload();
		window.addEventListener('krona:tasks-updated', onRefresh);
		window.addEventListener('krona:sessions-updated', onRefresh);
		window.addEventListener('krona:challenges-updated', onRefresh);
		return () => {
			window.removeEventListener('krona:tasks-updated', onRefresh);
			window.removeEventListener('krona:sessions-updated', onRefresh);
			window.removeEventListener('krona:challenges-updated', onRefresh);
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
