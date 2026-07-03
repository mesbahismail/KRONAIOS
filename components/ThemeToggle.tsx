'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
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

	const toggle = () => {
		const next = !dark;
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
			component="button"
			type="button"
			role="switch"
			aria-checked={dark}
			aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
			onClick={toggle}
			className="krona-theme-toggle"
			sx={{
				width: 44,
				height: 26,
				borderRadius: '999px',
				border: 'none',
				px: '2px',
				py: 0,
				cursor: 'pointer',
				flexShrink: 0,
				background: 'var(--krona-accent-gradient)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: dark ? 'flex-end' : 'flex-start',
				transition: 'justify-content 0.22s ease',
				boxShadow: 'var(--krona-accent-shadow)',
				overflow: 'hidden',
			}}
		>
			<Box
				sx={{
					width: 22,
					height: 22,
					borderRadius: '50%',
					bgcolor: '#fff',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					color: 'var(--krona-accent)',
					boxShadow: 'none',
					flexShrink: 0,
				}}
			>
				{dark ? <Moon size={12} strokeWidth={2.25} /> : <Sun size={12} strokeWidth={2.25} />}
			</Box>
		</Box>
	);
}
