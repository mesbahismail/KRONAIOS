'use client';

import * as React from 'react';
import { Box, Typography, IconButton } from '@mui/joy';
import { Play, SkipForward, RotateCcw } from 'lucide-react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { logEventSync } from '@/lib/telemetry';
import {
	kronaPrimaryButtonSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';

const SECONDARY_SIZE = 48;
const PRIMARY_SIZE = Math.round(SECONDARY_SIZE * 1.5);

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
				return (
					<>
						<span role="img" aria-label="work">
							💪
						</span>
						Working hard!
					</>
				);
			case 'break':
				return (
					<>
						<span role="img" aria-label="break">
							🔋
						</span>
						Short break
					</>
				);
			case 'longBreak':
				return (
					<>
						<span role="img" aria-label="long break">
							☕
						</span>
						Long break
					</>
				);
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
				gap: 1.5,
				width: '100%',
				minHeight: 0,
				justifyContent: 'center',
			}}
		>
			<Box
				sx={{
					width: '100%',
					display: 'flex',
					alignItems: 'stretch',
					gap: 0.5,
					borderRadius: '999px',
					border: '1px solid rgba(255,255,255,0.24)',
					p: 0.5,
					boxSizing: 'border-box',
				}}
			>
				{(['work', 'break', 'longBreak'] as const).map((m) => {
					const label =
						m === 'work' ? 'Work' : m === 'break' ? 'Short break' : 'Long break';
					const active = mode === m;
					return (
						<Box
							key={m}
							component="button"
							type="button"
							onClick={() => setMode(m)}
							sx={{
								flex: '1 1 33.333%',
								minWidth: 0,
								border: 'none',
								cursor: 'pointer',
								fontWeight: 600,
								fontSize: { xs: 11, sm: 13 },
								borderRadius: '999px',
								px: 1,
								py: 1,
								color: '#fff',
								fontFamily: 'Poppins, sans-serif',
								background: active
									? 'var(--krona-accent-gradient)'
									: 'transparent',
								transition: 'background 0.2s',
								'&:hover': {
									background: active
										? 'var(--krona-accent-gradient-hover)'
										: 'rgba(255,255,255,0.08)',
								},
							}}
						>
							{label}
						</Box>
					);
				})}
			</Box>

			<Box sx={{ textAlign: 'center', width: '100%' }}>
				<Typography
					sx={{
						fontSize: '0.95rem',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 1,
						color: 'rgba(255,255,255,0.92)',
						mb: 0.25,
					}}
				>
					{statusLine}
				</Typography>
				<Typography
					level="h1"
					sx={{
						fontSize: { xs: '44px', sm: '56px', md: '64px' },
						lineHeight: 1.05,
						background:
							'linear-gradient(to bottom, #ffffffff, rgba(220, 220, 220, 0.64))',
						WebkitBackgroundClip: 'text',
						WebkitTextFillColor: 'transparent',
						letterSpacing: '-1px',
					}}
				>
					{format(remaining)}
				</Typography>
			</Box>

			{selectedTaskLabel && mode === 'work' && (
				<Typography
					level="body-sm"
					sx={{
						color: 'rgba(255,255,255,0.75)',
						textAlign: 'center',
						maxWidth: '100%',
						px: 1,
					}}
				>
					Tracking: {selectedTaskLabel}
				</Typography>
			)}

			<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 0.5 }}>
				<IconButton
					onClick={onReset}
					sx={{
						...kronaSecondaryIconButtonSx,
						width: SECONDARY_SIZE,
						height: SECONDARY_SIZE,
					}}
				>
					<RotateCcw size={22} />
				</IconButton>
				<IconButton
					onClick={running ? onPause : onStart}
					sx={{
						...kronaPrimaryButtonSx,
						width: PRIMARY_SIZE,
						height: PRIMARY_SIZE,
						borderRadius: '50%',
					}}
				>
					{!running ? (
						<Play size={36} fill="#fff" color="#fff" />
					) : (
						<svg width={32} height={32} viewBox="0 0 24 24" fill="#fff">
							<title>Pause</title>
							<rect x="5" y="4" width="4" height="16" />
							<rect x="15" y="4" width="4" height="16" />
						</svg>
					)}
				</IconButton>
				<IconButton
					onClick={onSkip}
					sx={{
						...kronaSecondaryIconButtonSx,
						width: SECONDARY_SIZE,
						height: SECONDARY_SIZE,
					}}
				>
					<SkipForward size={22} />
				</IconButton>
			</Box>
		</Box>
	);
}
