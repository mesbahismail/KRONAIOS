'use client';

import { Box } from '@mui/joy';

export default function Background() {
	return (
		<Box
			sx={{
				position: 'fixed',
				inset: 0,
				zIndex: 0,
				overflow: 'hidden',
				pointerEvents: 'none',
				background:
					'linear-gradient(168deg, #06040d 0%, #0c0618 28%, #10081f 55%, #080510 100%)',
				'@keyframes kronaBgFlowA': {
					'0%, 100%': {
						transform: 'translate(-6%, -4%) scale(1) rotate(0deg)',
						opacity: 0.85,
					},
					'40%': {
						transform: 'translate(8%, 6%) scale(1.08) rotate(3deg)',
						opacity: 1,
					},
					'70%': {
						transform: 'translate(2%, -10%) scale(0.96) rotate(-2deg)',
						opacity: 0.78,
					},
				},
				'@keyframes kronaBgFlowB': {
					'0%, 100%': {
						transform: 'translate(4%, 8%) scale(1.05) rotate(0deg)',
						opacity: 0.75,
					},
					'35%': {
						transform: 'translate(-10%, -4%) scale(0.92) rotate(-4deg)',
						opacity: 0.95,
					},
					'65%': {
						transform: 'translate(-3%, 12%) scale(1.12) rotate(2deg)',
						opacity: 0.82,
					},
				},
				'@keyframes kronaBgFlowC': {
					'0%, 100%': { transform: 'translate(0, 0) scale(1)', opacity: 0.55 },
					'50%': {
						transform: 'translate(-12%, 8%) scale(1.15)',
						opacity: 0.72,
					},
				},
				'&::before': {
					content: '""',
					position: 'absolute',
					inset: '-25%',
					background: `
						radial-gradient(ellipse 85% 70% at 18% 22%, rgba(124, 58, 237, 0.42) 0%, transparent 52%),
						radial-gradient(ellipse 70% 55% at 78% 18%, rgba(139, 92, 246, 0.28) 0%, transparent 48%),
						radial-gradient(ellipse 60% 80% at 55% 88%, rgba(91, 33, 182, 0.35) 0%, transparent 50%)
					`,
					filter: 'blur(2px)',
					animation: 'kronaBgFlowA 28s ease-in-out infinite',
					willChange: 'transform',
				},
				'&::after': {
					content: '""',
					position: 'absolute',
					inset: '-20%',
					background: `
						radial-gradient(ellipse 75% 65% at 85% 72%, rgba(168, 85, 247, 0.32) 0%, transparent 55%),
						radial-gradient(ellipse 90% 50% at 12% 65%, rgba(76, 29, 149, 0.38) 0%, transparent 52%),
						radial-gradient(ellipse 50% 45% at 48% 48%, rgba(192, 38, 211, 0.12) 0%, transparent 45%)
					`,
					filter: 'blur(3px)',
					animation: 'kronaBgFlowB 34s ease-in-out infinite',
					animationDelay: '-6s',
					willChange: 'transform',
				},
			}}
		>
			<Box
				aria-hidden
				sx={{
					position: 'absolute',
					inset: '-15%',
					background:
						'radial-gradient(ellipse 120% 100% at 50% -10%, rgba(167, 139, 250, 0.15) 0%, transparent 42%)',
					animation: 'kronaBgFlowC 22s ease-in-out infinite',
					animationDelay: '-4s',
					mixBlendMode: 'screen',
					willChange: 'transform',
				}}
			/>
			<Box
				aria-hidden
				sx={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(125deg, transparent 0%, rgba(15, 8, 28, 0.65) 45%, rgba(8, 4, 16, 0.85) 100%)',
					pointerEvents: 'none',
				}}
			/>
		</Box>
	);
}
