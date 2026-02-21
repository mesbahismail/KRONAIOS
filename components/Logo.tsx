'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';

export default function Logo() {
	return (
		<Box
			aria-label="Krona logo"
			sx={{
				width: 28,
				height: 28,
				borderRadius: '8px',
				background:
					'linear-gradient(135deg, rgba(99,102,241,1) 0%, rgba(83,79,255,1) 100%)',
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				color: '#fff',
				fontWeight: 700,
				fontSize: 14,
				lineHeight: 1,
			}}
		>
			K
		</Box>
	);
}
