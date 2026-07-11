'use client';

import * as React from 'react';
import { notifyVacationModeUpdated } from '@/lib/kronaDataEvents';
import { localDateKey } from '@/lib/localDate';
import { showKronaError } from '@/lib/kronaToast';
import { supabase } from '@/lib/supabaseClient';
import {
	buildVacationSettingsForToggle,
	isVacationModeActive,
	markTodayVacationIfActive,
	normalizeVacationSettings,
	readVacationDays,
	syncVacationModeCache,
} from '@/lib/vacationMode';
import {
	loadUserAppSettings,
	saveUserAppSettings,
	type VacationSettings,
} from '@/lib/userAppSettings';

type VacationModeState = {
	active: boolean;
	days: string[];
	loading: boolean;
	setActive: (next: boolean) => Promise<void>;
	isVacationDay: (dateKey: string) => boolean;
};

const VacationModeContext = React.createContext<VacationModeState | null>(null);

export function useVacationMode(): VacationModeState {
	const ctx = React.useContext(VacationModeContext);
	if (!ctx) {
		throw new Error('useVacationMode must be used within VacationModeProvider');
	}
	return ctx;
}

export function VacationModeProvider({ children }: { children: React.ReactNode }) {
	const [active, setActiveState] = React.useState(() => isVacationModeActive());
	const [days, setDays] = React.useState<string[]>(() => readVacationDays());
	const [loading, setLoading] = React.useState(true);
	const userIdRef = React.useRef<string | null>(null);
	const activeRef = React.useRef(active);
	const daysRef = React.useRef(days);
	const savingRef = React.useRef(false);

	React.useEffect(() => {
		activeRef.current = active;
	}, [active]);
	React.useEffect(() => {
		daysRef.current = days;
	}, [days]);

	const applyVacation = React.useCallback((vacation: VacationSettings) => {
		setActiveState(vacation.active);
		setDays(vacation.days);
		syncVacationModeCache(vacation.active, vacation.days);
	}, []);

	const resolveUserId = React.useCallback(async (): Promise<string | null> => {
		if (userIdRef.current) return userIdRef.current;
		const {
			data: { user },
		} = await supabase.auth.getUser();
		if (!user) return null;
		userIdRef.current = user.id;
		return user.id;
	}, []);

	const hydrate = React.useCallback(async () => {
		try {
			const userId = await resolveUserId();
			if (!userId) {
				userIdRef.current = null;
				applyVacation(normalizeVacationSettings(null));
				return;
			}

			const settings = await loadUserAppSettings(userId);
			let vacation = normalizeVacationSettings(settings.vacation);
			if (vacation.active) {
				const withToday = markTodayVacationIfActive(vacation);
				if (withToday.days.length !== vacation.days.length) {
					vacation = withToday;
					await saveUserAppSettings(userId, { vacation });
				}
			}
			// Don't clobber an in-flight toggle.
			if (savingRef.current) return;
			applyVacation(vacation);
		} catch {
			if (!savingRef.current) {
				applyVacation(normalizeVacationSettings(null));
			}
		} finally {
			setLoading(false);
		}
	}, [applyVacation, resolveUserId]);

	React.useEffect(() => {
		void hydrate();
	}, [hydrate]);

	React.useEffect(() => {
		const onRefresh = () => {
			if (savingRef.current) return;
			void hydrate();
		};
		window.addEventListener('krona:vacation-updated', onRefresh);
		return () => window.removeEventListener('krona:vacation-updated', onRefresh);
	}, [hydrate]);

	React.useEffect(() => {
		if (!active) return;
		const tick = () => {
			const today = localDateKey();
			if (daysRef.current.includes(today)) return;
			void (async () => {
				const userId = await resolveUserId();
				if (!userId || savingRef.current) return;
				const settings = await loadUserAppSettings(userId);
				const vacation = markTodayVacationIfActive(
					normalizeVacationSettings(settings.vacation),
				);
				if (!vacation.active) return;
				const saved = await saveUserAppSettings(userId, { vacation });
				if (!saved) return;
				applyVacation(vacation);
			})();
		};
		tick();
		const interval = window.setInterval(tick, 60_000);
		return () => window.clearInterval(interval);
	}, [active, applyVacation, resolveUserId]);

	const setActive = React.useCallback(
		async (next: boolean) => {
			if (savingRef.current) return;
			savingRef.current = true;

			const previous: VacationSettings = {
				active: activeRef.current,
				days: daysRef.current,
			};

			const optimistic = buildVacationSettingsForToggle(previous, next);
			applyVacation(optimistic);

			try {
				const userId = await resolveUserId();
				if (!userId) {
					applyVacation(previous);
					showKronaError('Could not update vacation mode. Please sign in again.');
					return;
				}

				const settings = await loadUserAppSettings(userId);
				const vacation = buildVacationSettingsForToggle(
					normalizeVacationSettings(settings.vacation),
					next,
				);
				const saved = await saveUserAppSettings(userId, { vacation });
				if (!saved) {
					applyVacation(previous);
					showKronaError('Could not update vacation mode. Please try again.');
					return;
				}
				applyVacation(vacation);
				notifyVacationModeUpdated();
			} catch {
				applyVacation(previous);
				showKronaError('Could not update vacation mode. Please try again.');
			} finally {
				savingRef.current = false;
				setLoading(false);
			}
		},
		[applyVacation, resolveUserId],
	);

	const value = React.useMemo(
		() => ({
			active,
			days,
			loading,
			setActive,
			isVacationDay: (dateKey: string) => days.includes(dateKey),
		}),
		[active, days, loading, setActive],
	);

	return (
		<VacationModeContext.Provider value={value}>{children}</VacationModeContext.Provider>
	);
}
