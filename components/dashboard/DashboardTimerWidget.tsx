'use client';

import * as React from 'react';
import { Box, Typography, Button, IconButton } from '@mui/joy';
import { Play, SkipForward, RotateCcw } from 'lucide-react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { logEventSync } from '@/lib/telemetry';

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
				gap: 2,
				width: '100%',
				py: 1,
			}}
		>
			<Box
				sx={{
					minWidth: 0,
					width: '100%',
					maxWidth: 360,
					height: 44,
					display: 'flex',
					alignItems: 'center',
					gap: 0.5,
					borderRadius: '100px',
					border: '1px solid rgba(255,255,255,0.32)',
					p: 0.5,
					flexWrap: 'wrap',
					justifyContent: 'center',
				}}
			>
				{(['work', 'break', 'longBreak'] as const).map((m) => {
					const label =
						m === 'work' ? 'Work' : m === 'break' ? 'Short break' : 'Long break';
					const active = mode === m;
					return (
						<Button
							key={m}
							variant={active ? 'solid' : 'plain'}
							color="primary"
							size="sm"
							onClick={() => setMode(m)}
							sx={{
								fontWeight: 600,
								fontSize: { xs: 12, sm: 14 },
								borderRadius: '100px',
								px: { xs: 1, sm: 1.75 },
								color: '#fff',
								minHeight: 36,
								background: active
									? 'var(--krona-accent-gradient)'
									: 'transparent',
								'&:hover': {
									background: active
										? 'var(--krona-accent-gradient-hover)'
										: 'rgba(255,255,255,0.08)',
								},
							}}
						>
							{label}
						</Button>
					);
				})}
			</Box>

			<Box sx={{ textAlign: 'center', width: '100%' }}>
				<Typography
					sx={{
						fontSize: '1rem',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 1,
						color: 'rgba(255,255,255,0.92)',
						mb: 0.5,
					}}
				>
					{statusLine}
				</Typography>
				<Typography
					level="h1"
					sx={{
						fontSize: { xs: '48px', sm: '64px', md: '72px' },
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
					size="lg"
					onClick={onReset}
					sx={{
						width: 52,
						height: 52,
						backgroundColor: 'rgba(255,255,255,0.14)',
						borderRadius: '100px',
						color: '#fff',
						'&:hover': { backgroundColor: 'rgba(255,255,255,0.22)' },
					}}
				>
					<RotateCcw size={22} />
				</IconButton>
				<IconButton
					size="lg"
					onClick={running ? onPause : onStart}
					sx={{
						width: 68,
						height: 68,
						borderRadius: '50%',
						background: 'var(--krona-accent-gradient)',
						color: '#fff',
						'&:hover': {
							background: 'var(--krona-accent-gradient-hover)',
							boxShadow: 'var(--krona-accent-shadow)',
						},
					}}
				>
					{!running ? (
						<Play size={32} fill="#fff" color="#fff" />
					) : (
						<svg width="28" height="28" viewBox="0 0 24 24" fill="#fff">
							<title>Pause</title>
							<rect x="5" y="4" width="4" height="16" />
							<rect x="15" y="4" width="4" height="16" />
						</svg>
					)}
				</IconButton>
				<IconButton
					size="lg"
					onClick={onSkip}
					sx={{
						width: 52,
						height: 52,
						backgroundColor: 'rgba(255,255,255,0.14)',
						borderRadius: '100px',
						color: '#fff',
						'&:hover': { backgroundColor: 'rgba(255,255,255,0.22)' },
					}}
				>
					<SkipForward size={22} />
				</IconButton>
			</Box>
		</Box>
	);
}
