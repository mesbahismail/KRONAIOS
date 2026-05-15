'use client';

import { Box } from '@mui/joy';

/**
 * Static mesh gradient (no blur / no animation) so the GPU is not repainting
 * full-viewport filtered layers every frame.
 */
export default function Background() {
	return (
		<Box
			sx={{
				position: 'fixed',
				inset: 0,
				zIndex: 0,
				overflow: 'hidden',
				pointerEvents: 'none',
				background: `
					linear-gradient(168deg, #06040d 0%, #0c0618 38%, #0a0516 100%),
					radial-gradient(ellipse 100% 80% at 12% 8%, rgba(124, 58, 237, 0.35) 0%, transparent 55%),
					radial-gradient(ellipse 90% 70% at 88% 12%, rgba(139, 92, 246, 0.22) 0%, transparent 50%),
					radial-gradient(ellipse 70% 60% at 70% 92%, rgba(91, 33, 182, 0.28) 0%, transparent 52%),
					radial-gradient(ellipse 55% 45% at 35% 55%, rgba(192, 38, 211, 0.08) 0%, transparent 45%)
				`,
			}}
		/>
	);
}
