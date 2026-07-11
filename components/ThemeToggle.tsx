'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useColorScheme } from '@mui/joy/styles';
import KronaSwitch from '@/components/krona/KronaSwitch';

export default function ThemeToggle() {
	const { setMode } = useColorScheme();
	const [dark, setDark] = React.useState(true);

	React.useEffect(() => {
		const root = document.documentElement;
		try {
			const saved = localStorage.getItem('krona-theme');
			if (saved === 'light') {
				root.classList.remove('dark');
				setDark(false);
				return;
			}
			if (saved === 'dark') {
				root.classList.add('dark');
				setDark(true);
				return;
			}
		} catch {
			/* ignore */
		}
		setDark(root.classList.contains('dark'));
	}, []);

	const toggle = (next: boolean) => {
		const root = document.documentElement;
		root.classList.toggle('dark', next);
		setDark(next);
		setMode(next ? 'dark' : 'light');
		try {
			localStorage.setItem('krona-theme', next ? 'dark' : 'light');
		} catch {
			/* ignore */
		}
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
