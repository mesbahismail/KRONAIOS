'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import KronaSwitch from '@/components/krona/KronaSwitch';
import {
	applyKronaTheme,
	getKronaTheme,
	KRONA_THEME_CHANGE_EVENT,
	type KronaThemeChangeDetail,
} from '@/lib/kronaTheme';

export default function ThemeToggle() {
	const [dark, setDark] = React.useState(true);

	React.useEffect(() => {
		setDark(getKronaTheme() === 'dark');

		const onThemeChange = (event: Event) => {
			const detail = (event as CustomEvent<KronaThemeChangeDetail>).detail;
			setDark((detail?.theme ?? getKronaTheme()) === 'dark');
		};
		window.addEventListener(KRONA_THEME_CHANGE_EVENT, onThemeChange);
		return () =>
			window.removeEventListener(KRONA_THEME_CHANGE_EVENT, onThemeChange);
	}, []);

	const toggle = (next: boolean) => {
		applyKronaTheme(next ? 'dark' : 'light');
	};

	return (
		<KronaSwitch
			className="krona-theme-toggle"
			checked={dark}
			onChange={toggle}
			aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
			checkedIcon={<Moon size={12} strokeWidth={2.25} />}
			uncheckedIcon={<Sun size={12} strokeWidth={2.25} />}
		/>
	);
}
