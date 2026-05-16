'use client';

import * as React from 'react';
import { Box, Switch, Typography } from '@mui/joy';
import { Moon, Sun } from 'lucide-react';
import { useColorScheme } from '@mui/joy/styles';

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

	const onChange = (checked: boolean) => {
		const next = checked;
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
		<Box
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: 0.75,
			}}
			aria-label={dark ? 'Dark mode on' : 'Light mode on'}
		>
			<Sun size={14} color="var(--krona-text-muted)" aria-hidden />
			<Switch
				size="sm"
				checked={dark}
				onChange={(e) => onChange(e.target.checked)}
				sx={{
					'--Switch-trackBackground': 'var(--krona-secondary-bg)',
					'--Switch-thumbBackground': 'var(--krona-text)',
				}}
			/>
			<Moon size={14} color="var(--krona-text-muted)" aria-hidden />
		</Box>
	);
}
