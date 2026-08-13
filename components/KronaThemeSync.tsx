'use client';

import * as React from 'react';
import { useColorScheme } from '@mui/joy/styles';
import {
	applyKronaTheme,
	getKronaTheme,
	isKronaThemeDark,
	KRONA_THEME_CHANGE_EVENT,
	KRONA_THEME_STORAGE_KEY,
	resolveKronaTheme,
	type KronaThemeChangeDetail,
	type KronaThemeSeason,
} from '@/lib/kronaTheme';

/** Keeps Joy UI color scheme in sync with Krona season — never writes html attrs. */
export default function KronaThemeSync() {
	const { mode, setMode } = useColorScheme();
	const modeRef = React.useRef(mode);
	modeRef.current = mode;

	React.useEffect(() => {
		const syncJoy = (season?: KronaThemeSeason) => {
			const next = isKronaThemeDark(season ?? getKronaTheme())
				? 'dark'
				: 'light';
			if (modeRef.current === next) return;
			setMode(next);
		};

		syncJoy();

		const onThemeChange = (event: Event) => {
			const detail = (event as CustomEvent<KronaThemeChangeDetail>).detail;
			syncJoy(detail?.theme);
		};
		window.addEventListener(KRONA_THEME_CHANGE_EVENT, onThemeChange);

		const onStorage = (event: StorageEvent) => {
			if (event.key !== KRONA_THEME_STORAGE_KEY || event.newValue == null) {
				return;
			}
			applyKronaTheme(resolveKronaTheme(event.newValue));
		};
		window.addEventListener('storage', onStorage);

		return () => {
			window.removeEventListener(KRONA_THEME_CHANGE_EVENT, onThemeChange);
			window.removeEventListener('storage', onStorage);
		};
	}, [setMode]);

	return null;
}
