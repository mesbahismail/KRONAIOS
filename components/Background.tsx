'use client';

import { Box } from '@mui/joy';

/** App-wide fixed background; follows `--krona-bg-gradient` (light / dark). */
export default function Background() {
	return (
		<Box
			sx={{
				position: 'fixed',
				inset: 0,
				zIndex: 0,
				overflow: 'hidden',
				pointerEvents: 'none',
				background: 'var(--krona-bg-gradient)',
				backgroundAttachment: 'fixed',
			}}
		/>
	);
}
