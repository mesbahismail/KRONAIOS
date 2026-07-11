'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';
import Button from '@mui/joy/Button';
import Typography from '@mui/joy/Typography';
import Link from '@mui/joy/Link';
import Logo from '@/components/Logo';
import { kronaNavBarSx } from '@/lib/kronaStyles';
import { useRouter } from 'next/navigation';

export default function TopLanding() {
	return (
		<Box
			sx={{
				width: '100%',
				maxWidth: '100vw',
				px: { xs: 2, md: '80px' },
				py: 2,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center', // Center content horizontally
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				zIndex: 10,
				...kronaNavBarSx,
				boxShadow: 'none',
				boxSizing: 'border-box',
			}}
		>
			{/* Logo and KRONA */}
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					flexDirection: 'row',
					height: '100%',
					cursor: 'default',
					gap: 1,
				}}
			>
				<Logo />
				<Typography
					level="h3"
					sx={{
						fontFamily: "'Poppins', Poppins, sans-serif",
						fontWeight: 600,
						letterSpacing: '0.5px',
						color: 'var(--krona-text)',
					}}
				>
					KRONA
				</Typography>
			</Box>
		</Box>
	);
}
