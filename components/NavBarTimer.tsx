'use client';

import * as React from 'react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { Box, Typography, IconButton, Tooltip } from '@mui/joy';
import { Play, Pause, SkipForward, RotateCcw } from 'lucide-react';
import { kronaNavTimerTaskBadgeSx, kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';
import { useSelectedTimerTask } from '@/lib/selectedTimerTask';

const navControlSx = {
	...kronaSecondaryIconButtonSx,
	color: 'var(--krona-text)',
	flexShrink: 0,
	'&:hover': {
		bgcolor: 'var(--krona-secondary-bg)',
		opacity: 0.92,
	},
};

function modeLabel(mode: 'work' | 'break' | 'longBreak') {
	if (mode === 'work') return '💪 Work';
	if (mode === 'break') return '🔋 Short Break';
	return '☕ Long Break';
}

function TimerTaskBadge({ taskName }: { taskName: string }) {
	return (
		<Box
			sx={kronaNavTimerTaskBadgeSx}
			title={taskName}
			aria-label={`Task: ${taskName}`}
		>
			<Typography
				level="body-sm"
				sx={{
					fontWeight: 600,
					fontSize: 13,
					overflow: 'hidden',
					textOverflow: 'ellipsis',
					whiteSpace: 'nowrap',
					minWidth: 0,
				}}
			>
				{taskName}
			</Typography>
		</Box>
	);
}

/** Focus timer + controls shown in the center of the app nav bar on every page. */
export default function NavBarTimer() {
	const { remaining, running, start, pause, skip, reset, format, mode } =
		usePomodoroTimer();
	const { taskName } = useSelectedTimerTask();
	const showTaskBadge = mode === 'work' && Boolean(taskName);

	return (
		<Box
			role="group"
			aria-label="Focus timer"
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				gap: { xs: 0.5, sm: 1 },
				width: '100%',
				minWidth: 0,
			}}
		>
			<Typography
				level="body-md"
				component="span"
				sx={{
					fontFamily: 'Poppins, sans-serif',
					fontSize: { xs: 13, sm: 16 },
					fontWeight: 500,
					color: 'var(--krona-text)',
					whiteSpace: 'nowrap',
					flexShrink: 0,
				}}
			>
				{modeLabel(mode)}
			</Typography>
			{showTaskBadge && taskName ? <TimerTaskBadge taskName={taskName} /> : null}
			<Typography
				level="body-md"
				sx={{
					fontFamily: 'Poppins, sans-serif',
					fontSize: { xs: 14, sm: 16 },
					fontWeight: 600,
					color: 'var(--krona-text)',
					minWidth: { xs: 52, sm: 64 },
					textAlign: 'center',
					flexShrink: 0,
					fontVariantNumeric: 'tabular-nums',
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
