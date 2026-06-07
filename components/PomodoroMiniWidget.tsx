import React from 'react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { Box, Typography, IconButton, Tooltip } from '@mui/joy';
import { Play, Pause, SkipForward, RotateCcw } from 'lucide-react';
import { kronaNavTimerTaskBadgeSx, kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';
import { useSelectedTimerTask } from '@/lib/selectedTimerTask';

const navControlSx = {
	...kronaSecondaryIconButtonSx,
	color: 'var(--krona-text)',
	'&:hover': {
		bgcolor: 'var(--krona-secondary-bg)',
		opacity: 0.92,
	},
};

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

export default function PomodoroMiniWidget() {
	const pomodoro = usePomodoroTimer();
	const { remaining, running, start, pause, skip, reset, format, mode } =
		pomodoro;
	const { taskName } = useSelectedTimerTask();
	const showTaskBadge = mode === 'work' && Boolean(taskName);

	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				width: '100%',
				minWidth: 0,
			}}
		>
			<Box
				sx={{
					display: { xs: 'none', sm: 'flex' },
					alignItems: 'center',
					gap: 0.75,
					minWidth: 0,
					flex: '1 1 auto',
				}}
			>
				<Typography
					level="body-md"
					component="span"
					sx={{
						fontFamily: 'Poppins, sans-serif',
						fontSize: '16px',
						fontWeight: 500,
						color: 'var(--krona-text)',
						whiteSpace: 'nowrap',
						flexShrink: 0,
					}}
				>
					{mode === 'work' && '💪 Work'}
					{mode === 'break' && '🔋 Short Break'}
					{mode === 'longBreak' && '☕ Long Break'}
				</Typography>
				{showTaskBadge && taskName ? <TimerTaskBadge taskName={taskName} /> : null}
			</Box>
			{showTaskBadge && taskName ? (
				<Box sx={{ display: { xs: 'inline-flex', sm: 'none' }, minWidth: 0 }}>
					<TimerTaskBadge taskName={taskName} />
				</Box>
			) : null}
			<Typography
				level="body-md"
				sx={{
					fontFamily: 'Poppins, sans-serif',
					fontSize: 16,
					fontWeight: 600,
					color: 'var(--krona-text)',
					minWidth: 64,
					textAlign: 'center',
					flexShrink: 0,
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
