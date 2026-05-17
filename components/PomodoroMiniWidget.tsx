import React from 'react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { Box, Typography, IconButton, Tooltip } from '@mui/joy';
import { Play, Pause, SkipForward, RotateCcw } from 'lucide-react';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

const navControlSx = {
	...kronaSecondaryIconButtonSx,
	color: 'var(--krona-text)',
	'&:hover': {
		bgcolor: 'var(--krona-secondary-bg)',
		opacity: 0.92,
	},
};

export default function PomodoroMiniWidget() {
	const pomodoro = usePomodoroTimer();
	const { remaining, running, start, pause, skip, reset, format, mode } =
		pomodoro;

	return (
		<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
			<Box
				sx={{
					display: { xs: 'none', sm: 'flex' },
					alignItems: 'center',
					gap: 1,
				}}
			>
				<Typography
					level="body-md"
					sx={{
						fontFamily: 'Poppins, sans-serif',
						fontSize: '16px',
						fontWeight: 500,
						display: 'flex',
						alignItems: 'center',
						gap: '0.5em',
						color: 'var(--krona-text)',
					}}
				>
					<span>
						{mode === 'work' && '💪 Work'}
						{mode === 'break' && '🔋 Short Break'}
						{mode === 'longBreak' && '☕ Long Break'}
					</span>
				</Typography>
			</Box>
			<Typography
				level="body-md"
				sx={{
					fontFamily: 'Poppins, sans-serif',
					fontSize: 16,
					fontWeight: 600,
					color: 'var(--krona-text)',
					minWidth: 64,
					textAlign: 'center',
				}}
			>
				{format(remaining)}
			</Typography>
			{running ? (
				<Tooltip title="Pause">
					<IconButton size="sm" variant="plain" onClick={pause} sx={navControlSx}>
						<Pause size={18} />
					</IconButton>
				</Tooltip>
			) : (
				<Tooltip title="Start">
					<IconButton size="sm" variant="plain" onClick={start} sx={navControlSx}>
						<Play size={18} />
					</IconButton>
				</Tooltip>
			)}
			<Tooltip title="Skip">
				<IconButton size="sm" variant="plain" onClick={skip} sx={navControlSx}>
					<SkipForward size={18} />
				</IconButton>
			</Tooltip>
			<Tooltip title="Reset">
				<IconButton size="sm" variant="plain" onClick={reset} sx={navControlSx}>
					<RotateCcw size={18} />
				</IconButton>
			</Tooltip>
		</Box>
	);
}
