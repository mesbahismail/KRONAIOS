'use client';

import * as React from 'react';
import { IconButton, Tooltip } from '@mui/joy';
import { Moon, Sun } from 'lucide-react';
import { useColorScheme } from '@mui/joy/styles';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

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

	const toggle = () => {
		const root = document.documentElement;
		const next = !root.classList.contains('dark');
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
		<Tooltip title={dark ? 'Light mode' : 'Dark mode'}>
			<IconButton
				size="sm"
				aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
				onClick={toggle}
				sx={kronaSecondaryIconButtonSx}
			>
				{dark ? <Sun size={18} /> : <Moon size={18} />}
			</IconButton>
		</Tooltip>
	);
}
