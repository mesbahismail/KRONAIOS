'use client';

import * as React from 'react';
import { Box, Typography, IconButton } from '@mui/joy';
import { Clock, Play, SkipForward, RotateCcw } from 'lucide-react';
import {
	usePomodoroStats,
	usePomodoroTimer,
} from '@/components/PomodoroContext';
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
		formatHours,
		timerStyle,
	} = usePomodoroTimer();
	const { todayTotal } = usePomodoroStats();
	const workFree = timerStyle === 'workFree';

	const onStart = () => {
		logEventSync('timer_start', { mode: viewMode, style: timerStyle });
		start();
	};
	const onPause = () => {
		logEventSync('timer_pause', {
			mode: viewMode,
			remaining: displayRemaining,
			style: timerStyle,
		});
		pause();
	};
	const onSkip = () => {
		logEventSync('timer_skip', {
			from: viewMode,
			remaining: displayRemaining,
			style: timerStyle,
		});
		skip();
	};
	const onReset = () => {
		logEventSync('timer_reset', { mode: viewMode, style: timerStyle });
		reset();
	};

	const modeTabs = workFree
		? (['work', 'break'] as const)
		: (['work', 'break', 'longBreak'] as const);

	const statusLine = (() => {
		if (workFree) {
			if (!displayRunning) return <>Work free · Paused</>;
			return viewMode === 'work' ? <>Work free · Working</> : <>Work free · Resting</>;
		}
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

	const tabLabel = (m: 'work' | 'break' | 'longBreak') => {
		if (m === 'work') return 'Work';
		if (m === 'break') return workFree ? 'Rest' : 'Short break';
		return 'Long break';
	};

	const showTaskChip = Boolean(selectedTaskLabel && viewMode === 'work');
	/** Task chip adds a row — tighten vertical rhythm so the play button stays inside the card. */
	const compactStack = showTaskChip;
	const stackGap = compactStack ? 1.25 : TIMER_STACK_GAP;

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
				{modeTabs.map((m) => {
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
								flex: workFree ? '1 1 50%' : '1 1 33.333%',
							}}
						>
							{tabLabel(m)}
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
					gap: stackGap,
					width: '100%',
					minHeight: 0,
					pt: compactStack ? 0.5 : workFree ? 1.5 : 1,
					pb: compactStack ? 0.5 : 1,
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
							mb: compactStack ? 0.25 : 0.5,
							fontWeight: 500,
						}}
					>
						{statusLine}
					</Typography>
					<Typography
						level="h1"
						sx={{
							...kronaTimerCounterSx,
							...(compactStack
								? {
										fontSize: { xs: '48px', sm: '56px', md: '64px' },
										lineHeight: 1.05,
									}
								: null),
						}}
					>
						{format(displayRemaining)}
					</Typography>
				</Box>

				{workFree ? (
					<Box
						sx={{
							display: 'flex',
							gap: compactStack ? 1.5 : 2,
							justifyContent: 'center',
							flexWrap: 'wrap',
							width: '100%',
						}}
					>
						<Typography
							level="body-sm"
							sx={{
								color: 'var(--krona-text-muted)',
								fontWeight: 600,
								lineHeight: 1.2,
							}}
						>
							Work today{' '}
							<Box component="span" sx={{ color: 'var(--krona-text)' }}>
								{formatHours(todayTotal.work)}
							</Box>
						</Typography>
						<Typography
							level="body-sm"
							sx={{
								color: 'var(--krona-text-muted)',
								fontWeight: 600,
								lineHeight: 1.2,
							}}
						>
							Rest today{' '}
							<Box component="span" sx={{ color: 'var(--krona-text)' }}>
								{formatHours(todayTotal.rest)}
							</Box>
						</Typography>
					</Box>
				) : null}

				{showTaskChip ? (
					<Box
						sx={{
							...kronaActiveTaskChipSx,
							mx: 'auto',
							opacity: 1,
							py: 0.5,
							px: 1,
						}}
						title={selectedTaskLabel ?? undefined}
					>
						<Clock size={14} strokeWidth={2.25} color="var(--krona-text)" aria-hidden />
						<Typography
							level="body-sm"
							sx={{
								fontWeight: 600,
								fontSize: 12,
								lineHeight: 1.2,
								color: 'var(--krona-text)',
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

				<Box
					sx={{
						display: 'flex',
						gap: 2,
						alignItems: 'center',
						flexShrink: 0,
						mt: compactStack ? 0.25 : 0,
					}}
				>
					{!workFree ? (
						<IconButton
							className="krona-timer-control"
							onClick={onReset}
							sx={kronaTimerSecondaryControlSx}
						>
							<RotateCcw size={18} />
						</IconButton>
					) : null}
					<IconButton
						className="krona-timer-control--primary"
						onClick={displayRunning ? onPause : onStart}
						sx={kronaTimerPlayButtonSx}
					>
						{!displayRunning ? (
							<Play size={28} fill="#fff" color="#fff" />
						) : (
							<svg width={28} height={28} viewBox="0 0 24 24" fill="#fff">
								<rect x="6" y="5" width="4" height="14" rx="1" />
								<rect x="14" y="5" width="4" height="14" rx="1" />
							</svg>
						)}
					</IconButton>
					{!workFree ? (
						<IconButton
							className="krona-timer-control"
							onClick={onSkip}
							sx={kronaTimerSecondaryControlSx}
							aria-label="Skip"
						>
							<SkipForward size={18} />
						</IconButton>
					) : null}
				</Box>
			</Box>
		</Box>
	);
}
