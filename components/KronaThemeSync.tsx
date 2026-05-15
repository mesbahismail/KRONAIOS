'use client';

import * as React from 'react';
import { useColorScheme } from '@mui/joy/styles';

/** Keeps Joy UI color scheme in sync with `html.dark` / localStorage. */
export default function KronaThemeSync() {
	const { setMode } = useColorScheme();

	React.useEffect(() => {
		const apply = () => {
			const root = document.documentElement;
			let dark = root.classList.contains('dark');
			try {
				const saved = localStorage.getItem('krona-theme');
				if (saved === 'light') dark = false;
				if (saved === 'dark') dark = true;
				root.classList.toggle('dark', dark);
			} catch {
				/* ignore */
			}
			setMode(dark ? 'dark' : 'light');
		};
		apply();
		const observer = new MutationObserver(apply);
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['class'],
		});
		return () => observer.disconnect();
	}, [setMode]);

	return null;
}
