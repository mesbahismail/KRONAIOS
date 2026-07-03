'use client';

import * as React from 'react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { Box, Typography, IconButton, Tooltip } from '@mui/joy';
import { Clock, Play, Pause, SkipForward, RotateCcw, Repeat2 } from 'lucide-react';
import { kronaNavTimerControlSx, kronaNavTimerTaskBadgeSx } from '@/lib/kronaStyles';
import { useSelectedTimerTask } from '@/lib/selectedTimerTask';

function modeLabel(mode: 'work' | 'break' | 'longBreak') {
	if (mode === 'work') return '💪 Work';
	if (mode === 'break') return '🔋 Short Break';
	return '☕ Long Break';
}

function modeEmoji(mode: 'work' | 'break' | 'longBreak') {
	if (mode === 'work') return '💪';
	if (mode === 'break') return '🔋';
	return '☕';
}

function TimerTaskBadge({
	taskName,
	sx,
}: {
	taskName: string;
	sx?: React.ComponentProps<typeof Box>['sx'];
}) {
	return (
		<Box
			sx={[kronaNavTimerTaskBadgeSx, ...(sx ? (Array.isArray(sx) ? sx : [sx]) : [])]}
			title={taskName}
			aria-label={`Task: ${taskName}`}
		>
			<Clock size={16} strokeWidth={2.25} color="#fff" aria-hidden />
			<Typography
				level="body-sm"
				sx={{
					fontWeight: 600,
					fontSize: 13,
					lineHeight: 1.25,
					color: '#fff',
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
export default function NavBarTimer({
	compact = false,
}: {
	compact?: boolean;
}) {
	const { remaining, running, start, pause, skip, reset, format, mode } =
		usePomodoroTimer();
	const { taskName } = useSelectedTimerTask();
	const showTaskBadge = mode === 'work' && Boolean(taskName);

	if (compact) {
		return (
			<Box
				role="group"
				aria-label="Focus timer"
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 0.75,
					width: '100%',
					minWidth: 0,
				}}
			>
				<Typography
					component="span"
					aria-hidden
					sx={{
						fontSize: 14,
						lineHeight: 1,
						flexShrink: 0,
					}}
				>
					{modeEmoji(mode)}
				</Typography>
				<Typography
					level="body-md"
					sx={{
						fontFamily: 'Poppins, sans-serif',
						fontSize: 15,
						fontWeight: 600,
						color: 'var(--krona-text)',
						minWidth: 48,
						textAlign: 'center',
						flexShrink: 0,
						fontVariantNumeric: 'tabular-nums',
					}}
				>
					{format(remaining)}
				</Typography>
				<Box
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						flexShrink: 0,
						gap: 0.5,
						ml: 0.25,
					}}
				>
					{running ? (
						<Tooltip title="Pause">
							<IconButton
								size="sm"
								variant="plain"
								onClick={pause}
								sx={kronaNavTimerControlSx}
							>
								<Pause size={16} />
							</IconButton>
						</Tooltip>
					) : (
						<Tooltip title="Start">
							<IconButton
								size="sm"
								variant="plain"
								onClick={() => start(mode)}
								sx={kronaNavTimerControlSx}
							>
								<Play size={16} />
							</IconButton>
						</Tooltip>
					)}
					<Tooltip title="Skip">
						<IconButton
							size="sm"
							variant="plain"
							onClick={skip}
							sx={kronaNavTimerControlSx}
							aria-label="Skip"
						>
							<SkipForward size={16} />
						</IconButton>
					</Tooltip>
					<Tooltip title="Replay">
						<IconButton
							size="sm"
							variant="plain"
							onClick={reset}
							sx={kronaNavTimerControlSx}
							aria-label="Replay"
						>
							<Repeat2 size={16} />
						</IconButton>
					</Tooltip>
				</Box>
			</Box>
		);
	}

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
			{showTaskBadge && taskName ? (
				<TimerTaskBadge
					taskName={taskName}
					sx={{ ml: { xs: 0.5, sm: 1 } }}
				/>
			) : null}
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
					<IconButton size="sm" variant="plain" onClick={pause} sx={kronaNavTimerControlSx}>
						<Pause size={18} />
					</IconButton>
				</Tooltip>
			) : (
				<Tooltip title="Start">
					<IconButton
						size="sm"
						variant="plain"
						onClick={() => start(mode)}
						sx={kronaNavTimerControlSx}
					>
						<Play size={18} />
					</IconButton>
				</Tooltip>
			)}
			<Tooltip title="Skip">
				<IconButton size="sm" variant="plain" onClick={skip} sx={kronaNavTimerControlSx}>
					<SkipForward size={18} />
				</IconButton>
			</Tooltip>
			<Tooltip title="Reset">
				<IconButton size="sm" variant="plain" onClick={reset} sx={kronaNavTimerControlSx}>
					<RotateCcw size={18} />
				</IconButton>
			</Tooltip>
		</Box>
	);
}
