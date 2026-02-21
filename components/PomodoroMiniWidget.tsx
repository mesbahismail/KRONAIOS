'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import { usePomodoro } from './PomodoroContext';

export default function PomodoroMiniWidget() {
	const { mode, remaining, format, running } = usePomodoro();

	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				px: 1.5,
				py: 0.75,
				borderRadius: '999px',
				background: 'rgba(255,255,255,0.14)',
				color: '#fff',
			}}
		>
			<Typography level="body-sm" sx={{ color: '#fff', fontWeight: 600 }}>
				{mode === 'work' ? 'Focus' : mode === 'break' ? 'Break' : 'Long Break'}
			</Typography>
			<Typography level="body-sm" sx={{ color: '#fff', opacity: 0.92 }}>
				{format(remaining)} {running ? '•' : ''}
			</Typography>
		</Box>
	);
}
