'use client';

import * as React from 'react';
import { notifyVacationModeUpdated } from '@/lib/kronaDataEvents';
import { localDateKey } from '@/lib/localDate';
import { supabase } from '@/lib/supabaseClient';
import {
	buildVacationSettingsForToggle,
	markTodayVacationIfActive,
	normalizeVacationSettings,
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
	const [active, setActiveState] = React.useState(false);
	const [days, setDays] = React.useState<string[]>([]);
	const [loading, setLoading] = React.useState(true);
	const userIdRef = React.useRef<string | null>(null);

	const applyVacation = React.useCallback((vacation: VacationSettings) => {
		setActiveState(vacation.active);
		setDays(vacation.days);
		syncVacationModeCache(vacation.active, vacation.days);
	}, []);

	const hydrate = React.useCallback(async () => {
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				userIdRef.current = null;
				applyVacation(normalizeVacationSettings(null));
				return;
			}
			userIdRef.current = user.id;

			const settings = await loadUserAppSettings(user.id);
			let vacation = normalizeVacationSettings(settings.vacation);
			if (vacation.active) {
				const withToday = markTodayVacationIfActive(vacation);
				if (withToday.days.length !== vacation.days.length) {
					vacation = withToday;
					await saveUserAppSettings(user.id, { vacation }, user.email);
				}
			}
			applyVacation(vacation);
		} catch {
			applyVacation(normalizeVacationSettings(null));
		} finally {
			setLoading(false);
		}
	}, [applyVacation]);

	React.useEffect(() => {
		void hydrate();
	}, [hydrate]);

	React.useEffect(() => {
		const onRefresh = () => {
			void hydrate();
		};
		window.addEventListener('krona:vacation-updated', onRefresh);
		return () => window.removeEventListener('krona:vacation-updated', onRefresh);
	}, [hydrate]);

	React.useEffect(() => {
		if (!active) return;
		const tick = () => {
			const today = localDateKey();
			if (days.includes(today)) return;
			void (async () => {
				const userId = userIdRef.current;
				if (!userId) return;
				const settings = await loadUserAppSettings(userId);
				const vacation = markTodayVacationIfActive(
					normalizeVacationSettings(settings.vacation),
				);
				await saveUserAppSettings(userId, { vacation });
				applyVacation(vacation);
				notifyVacationModeUpdated();
			})();
		};
		tick();
		const interval = window.setInterval(tick, 60_000);
		return () => window.clearInterval(interval);
	}, [active, days, applyVacation]);

	const setActive = React.useCallback(
		async (next: boolean) => {
			const userId = userIdRef.current;
			if (!userId) return;
			const settings = await loadUserAppSettings(userId);
			const vacation = buildVacationSettingsForToggle(
				normalizeVacationSettings(settings.vacation),
				next,
			);
			await saveUserAppSettings(userId, { vacation });
			applyVacation(vacation);
			notifyVacationModeUpdated();
		},
		[applyVacation],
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
