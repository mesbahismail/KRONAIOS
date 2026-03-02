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
				background: '#111111',
				pointerEvents: 'none',
			}}
		/>
	);
}
