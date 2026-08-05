'use client';

import * as React from 'react';
import { Box, Typography, IconButton } from '@mui/joy';
import { Clock, Play, SkipForward, RotateCcw } from 'lucide-react';
import {
	usePomodoroStats,
	usePomodoroTimer,
} from '@/components/PomodoroContext';
import KronaSwitch from '@/components/krona/KronaSwitch';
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
			if (!displayRunning) return <>Work free · Off</>;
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
			{workFree ? (
				<Box
					sx={{
						width: '100%',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1.5,
						mb: 1,
						px: 0.25,
						flexShrink: 0,
					}}
				>
					<Box sx={{ minWidth: 0 }}>
						<Typography
							level="title-sm"
							sx={{ color: 'var(--krona-text)', fontWeight: 700 }}
						>
							Work free
						</Typography>
						<Typography
							level="body-xs"
							sx={{ color: 'var(--krona-text-muted)' }}
						>
							{displayRunning ? 'Timer on' : 'Timer off'}
						</Typography>
					</Box>
					<KronaSwitch
						checked={displayRunning}
						aria-label={displayRunning ? 'Turn work free off' : 'Turn work free on'}
						onChange={(checked) => {
							if (checked) onStart();
							else onPause();
						}}
					/>
				</Box>
			) : null}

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

				{workFree ? (
					<Box
						sx={{
							display: 'flex',
							gap: 2,
							justifyContent: 'center',
							flexWrap: 'wrap',
							width: '100%',
						}}
					>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', fontWeight: 600 }}
						>
							Work today{' '}
							<Box component="span" sx={{ color: 'var(--krona-text)' }}>
								{formatHours(todayTotal.work)}
							</Box>
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', fontWeight: 600 }}
						>
							Rest today{' '}
							<Box component="span" sx={{ color: 'var(--krona-text)' }}>
								{formatHours(todayTotal.rest)}
							</Box>
						</Typography>
					</Box>
				) : null}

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

				{!workFree ? (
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
									<rect x="6" y="5" width="4" height="14" rx="1" />
									<rect x="14" y="5" width="4" height="14" rx="1" />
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
				) : (
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
						<IconButton
							className="krona-timer-control"
							onClick={onReset}
							sx={kronaTimerSecondaryControlSx}
							aria-label="Reset period"
						>
							<RotateCcw size={18} />
						</IconButton>
						<IconButton
							className="krona-timer-control"
							onClick={onSkip}
							sx={kronaTimerSecondaryControlSx}
							aria-label="Skip to next period"
						>
							<SkipForward size={18} />
						</IconButton>
					</Box>
				)}
			</Box>
		</Box>
	);
}
