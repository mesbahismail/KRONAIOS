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
				background: 'linear-gradient(180deg, #181818 0%, #282828 100%)',
				pointerEvents: 'none',
			}}
		/>
	);
}
