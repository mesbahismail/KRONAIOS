'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';
import Button from '@mui/joy/Button';
import Typography from '@mui/joy/Typography';
import Link from '@mui/joy/Link';
import Logo from '@/components/Logo';
import { useRouter } from 'next/navigation';

export default function TopLanding() {
	const [isScrolled, setIsScrolled] = React.useState(false);

	React.useEffect(() => {
		const handleScroll = () => {
			setIsScrolled(window.scrollY > 10);
		};

		window.addEventListener('scroll', handleScroll, { passive: true });
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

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
				bgcolor: isScrolled ? 'rgba(26, 29, 38, 0.24)' : 'transparent',
				backdropFilter: isScrolled ? 'blur(16px)' : 'none',
				WebkitBackdropFilter: isScrolled ? 'blur(16px)' : 'none',
				transition:
					'background-color 0.3s, backdrop-filter 0.3s, box-shadow 0.2s',
				boxShadow: isScrolled ? '0 2px 16px 0 rgba(0,0,0,0.08)' : 'none',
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
						fontWeight: 700,
						letterSpacing: '0.5px',
						color: '#fff',
					}}
				>
					KRONA
				</Typography>
			</Box>
		</Box>
	);
}
