import React from 'react';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { Box, Typography, IconButton, Tooltip } from '@mui/joy';
import { Play, Pause, SkipForward, RotateCcw, Dumbbell, Battery, Coffee } from 'lucide-react';

export default function PomodoroMiniWidget() {
	// Global provider guarantees presence; no conditional hook usage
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
						color: '#fff',
					}}
				>
					<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
						{mode === 'work' && (
							<>
								<Dumbbell size={16} aria-hidden /> Work
							</>
						)}
						{mode === 'break' && (
							<>
								<Battery size={16} aria-hidden /> Short Break
							</>
						)}
						{mode === 'longBreak' && (
							<>
								<Coffee size={16} aria-hidden /> Long Break
							</>
						)}
					</span>
				</Typography>
			</Box>
			<Typography
				level="body-md"
				sx={{
					fontFamily: 'Poppins, sans-serif',
					fontSize: 16,
					fontWeight: 600,
					color: '#fff',
					minWidth: 64,
					textAlign: 'center',
				}}
			>
				{format(remaining)}
			</Typography>
			{running ? (
				<Tooltip title="Pause">
					<IconButton
						size="sm"
						variant="soft"
						color="primary"
						onClick={pause}
						sx={{
							borderRadius: '999px',
							background: 'rgba(255,255,255,0.12)',
							color: '#fff',
							'&:hover': { background: 'rgba(255,255,255,0.24)' },
						}}
					>
						<Pause size={18} />
					</IconButton>
				</Tooltip>
			) : (
				<Tooltip title="Start">
					<IconButton
						size="sm"
						variant="soft"
						color="primary"
						onClick={start}
						sx={{
							borderRadius: '999px',
							background: 'rgba(255,255,255,0.12)',
							color: '#fff',
							'&:hover': { background: 'rgba(255,255,255,0.24)' },
						}}
					>
						<Play size={18} />
					</IconButton>
				</Tooltip>
			)}
			<Tooltip title="Skip">
				<IconButton
					size="sm"
					variant="soft"
					color="neutral"
					onClick={skip}
					sx={{
						borderRadius: '999px',
						background: 'rgba(255,255,255,0.12)',
						color: '#fff',
						'&:hover': { background: 'rgba(255,255,255,0.24)' },
					}}
				>
					<SkipForward size={18} />
				</IconButton>
			</Tooltip>
			<Tooltip title="Reset">
				<IconButton
					size="sm"
					variant="soft"
					color="neutral"
					onClick={reset}
					sx={{
						borderRadius: '999px',
						background: 'rgba(255,255,255,0.12)',
						color: '#fff',
						'&:hover': { background: 'rgba(255,255,255,0.24)' },
					}}
				>
					<RotateCcw size={18} />
				</IconButton>
			</Tooltip>
		</Box>
	);
}
