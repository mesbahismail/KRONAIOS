'use client';

import * as React from 'react';
import { Box, Typography, IconButton } from '@mui/joy';
import { Play, SkipForward, RotateCcw } from 'lucide-react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { logEventSync } from '@/lib/telemetry';
import {
	kronaTabBarSx,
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
		mode,
		setMode,
		remaining,
		running,
		start,
		pause,
		skip,
		reset,
		format,
	} = usePomodoroTimer();

	const onStart = () => {
		logEventSync('timer_start', { mode });
		start();
	};
	const onPause = () => {
		logEventSync('timer_pause', { mode, remaining });
		pause();
	};
	const onSkip = () => {
		logEventSync('timer_skip', { from: mode, remaining });
		skip();
	};
	const onReset = () => {
		logEventSync('timer_reset', { mode });
		reset();
	};

	const statusLine = (() => {
		switch (mode) {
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
					const active = mode === m;
					return (
						<Box
							key={m}
							component="button"
							type="button"
							className="krona-timer-tab"
							onClick={() => setMode(m)}
							sx={{
								flex: '1 1 33.333%',
								minWidth: 0,
								border: 'none',
								cursor: 'pointer',
								fontWeight: 600,
								fontSize: { xs: 12, sm: 13 },
								borderRadius: '999px',
								px: 1,
								color: 'var(--krona-text)',
								fontFamily: 'Poppins, sans-serif',
								background: active
									? 'var(--krona-accent-gradient)'
									: 'transparent',
								transition: 'background 0.2s',
								'&:hover': {
									background: active
										? 'var(--krona-accent-gradient-hover)'
										: 'var(--krona-secondary-bg)',
								},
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
					<Typography
						level="h1"
						sx={{
							fontSize: { xs: '52px', sm: '64px', md: '72px' },
							lineHeight: 1.05,
							background:
								'linear-gradient(to bottom, var(--krona-text), color-mix(in srgb, var(--krona-text) 64%, transparent))',
							WebkitBackgroundClip: 'text',
							WebkitTextFillColor: 'transparent',
							letterSpacing: '-1px',
							fontWeight: 600,
						}}
					>
						{format(remaining)}
					</Typography>
				</Box>

				{selectedTaskLabel && mode === 'work' && (
					<Typography
						level="body-sm"
						sx={{
							color: 'var(--krona-text-muted)',
							textAlign: 'center',
							maxWidth: '100%',
							px: 1,
						}}
					>
						Tracking: {selectedTaskLabel}
					</Typography>
				)}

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
						onClick={running ? onPause : onStart}
						sx={kronaTimerPlayButtonSx}
					>
						{!running ? (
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
