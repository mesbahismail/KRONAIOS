'use client';

import * as React from 'react';
import { Box, Typography, IconButton } from '@mui/joy';
import { Clock, Play, SkipForward, RotateCcw } from 'lucide-react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { logEventSync } from '@/lib/telemetry';
import {
	kronaActiveTaskChipSx,
	kronaTabBarSx,
	kronaTabButtonSx,
	kronaTimerCounterSx,
	kronaTimerPlayButtonSx,
	kronaTimerSecondaryControlSx,
} from '@/lib/kronaStyles';

const TIMER_STACK_GAP = 3; // 24px

export default function DashboardTimerWidget({
	selectedTaskLabel,
}: {
	selectedTaskLabel?: string | null;
}) {
	const {
		viewMode,
		setMode,
		displayRemaining,
		displayRunning,
		start,
		pause,
		skip,
		reset,
		format,
	} = usePomodoroTimer();

	const onStart = () => {
		logEventSync('timer_start', { mode: viewMode });
		start();
	};
	const onPause = () => {
		logEventSync('timer_pause', { mode: viewMode, remaining: displayRemaining });
		pause();
	};
	const onSkip = () => {
		logEventSync('timer_skip', { from: viewMode, remaining: displayRemaining });
		skip();
	};
	const onReset = () => {
		logEventSync('timer_reset', { mode: viewMode });
		reset();
	};

	const statusLine = (() => {
		switch (viewMode) {
			case 'work':
				return <>💪 Working hard!</>;
			case 'break':
				return <>🔋 Short break</>;
			case 'longBreak':
				return <>☕ Long break</>;
			default:
				return null;
		}
	})();

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				width: '100%',
				minHeight: 0,
				flex: 1,
			}}
		>
			<Box sx={{ ...kronaTabBarSx, flexShrink: 0, width: '100%' }}>
				{(['work', 'break', 'longBreak'] as const).map((m) => {
					const label =
						m === 'work' ? 'Work' : m === 'break' ? 'Short break' : 'Long break';
					const active = viewMode === m;
					return (
						<Box
							key={m}
							component="button"
							type="button"
							className="krona-timer-tab"
							data-active={active ? 'true' : 'false'}
							onClick={() => setMode(m)}
							sx={{
								...kronaTabButtonSx(active),
								flex: '1 1 33.333%',
							}}
						>
							{label}
						</Box>
					);
				})}
			</Box>

			<Box
				sx={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					gap: TIMER_STACK_GAP,
					width: '100%',
					minHeight: 0,
					py: 1,
				}}
			>
				<Box sx={{ textAlign: 'center', width: '100%' }}>
					<Typography
						sx={{
							fontSize: { xs: '1.1rem', sm: '1.2rem' },
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							gap: 1,
							color: 'var(--krona-text)',
							opacity: 0.92,
							mb: 0.5,
							fontWeight: 500,
						}}
					>
						{statusLine}
					</Typography>
					<Typography level="h1" sx={kronaTimerCounterSx}>
						{format(displayRemaining)}
					</Typography>
				</Box>

				{selectedTaskLabel && viewMode === 'work' ? (
					<Box
						sx={{
							...kronaActiveTaskChipSx,
							mx: 'auto',
							opacity: viewMode === 'work' ? 1 : 0.88,
						}}
						title={selectedTaskLabel}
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
							{selectedTaskLabel}
						</Typography>
					</Box>
				) : null}

				<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
					<IconButton
						className="krona-timer-control"
						onClick={onReset}
						sx={kronaTimerSecondaryControlSx}
					>
						<RotateCcw size={18} />
					</IconButton>
					<IconButton
						className="krona-timer-control--primary"
						onClick={displayRunning ? onPause : onStart}
						sx={kronaTimerPlayButtonSx}
					>
						{!displayRunning ? (
							<Play size={28} fill="#fff" color="#fff" />
						) : (
							<svg width={28} height={28} viewBox="0 0 24 24" fill="#fff">
								<title>Pause</title>
								<rect x="5" y="4" width="4" height="16" />
								<rect x="15" y="4" width="4" height="16" />
							</svg>
						)}
					</IconButton>
					<IconButton
						className="krona-timer-control"
						onClick={onSkip}
						sx={kronaTimerSecondaryControlSx}
					>
						<SkipForward size={18} />
					</IconButton>
				</Box>
			</Box>
		</Box>
	);
}
