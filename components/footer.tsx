'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Link from '@mui/joy/Link';

export default function Footer() {
	return (
		<Box
			component="footer"
			sx={{
				width: '100%',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				gap: 1.5,
				py: 5,
				mt: 6,
			}}
		>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
				<Link href="/terms" underline="none" sx={{ color: '#fff', opacity: 0.85 }}>
					Terms
				</Link>
				<Link href="/about" underline="none" sx={{ color: '#fff', opacity: 0.85 }}>
					About
				</Link>
				<Link href="/contact" underline="none" sx={{ color: '#fff', opacity: 0.85 }}>
					Contact
				</Link>
			</Box>
			<Typography level="body-sm" sx={{ color: 'rgba(255,255,255,0.7)' }}>
				© {new Date().getFullYear()} KRONA
			</Typography>
		</Box>
	);
}
