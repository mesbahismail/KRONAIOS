'use client';

import * as React from 'react';
import { Box, Sheet, Typography, Link as JoyLink } from '@mui/joy';
import NextLink from 'next/link';
import Logo from '@/components/Logo';

type AuthTopBarProps = {
	/** Shown next to the brand (e.g. "Login", "Sign in") */
	title?: string;
};

export default function AuthTopBar({ title }: AuthTopBarProps) {
	return (
		<Sheet
			component="header"
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				px: { xs: 2, sm: '36px' },
				py: 0,
				bgcolor: 'transparent',
				height: 'var(--krona-top-height, 60px)',
				minHeight: 'var(--krona-top-height, 60px)',
				maxHeight: 'var(--krona-top-height, 60px)',
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				borderBottom: '1px solid rgba(255,255,255,0.24)',
				zIndex: 1300,
				background: 'rgba(24,24,28,0.42)',
				backdropFilter: 'blur(20px) saturate(160%)',
				WebkitBackdropFilter: 'blur(20px) saturate(160%)',
			}}
		>
			<JoyLink
				component={NextLink}
				href="/landing"
				underline="none"
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 1,
					color: '#fff',
					'&:hover': { opacity: 0.92 },
				}}
			>
				<Logo width={40} height={40} />
				<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
					<Typography
						level="title-lg"
						sx={{
							fontFamily: "'Poppins', Poppins, sans-serif",
							fontWeight: 700,
							letterSpacing: '0.5px',
							color: '#fff',
							fontSize: { xs: 18, sm: 20 },
						}}
					>
						KRONA
					</Typography>
					{title ? (
						<Typography
							level="body-md"
							sx={{
								color: 'rgba(255,255,255,0.72)',
								fontWeight: 500,
								display: { xs: 'none', sm: 'inline' },
							}}
						>
							· {title}
						</Typography>
					) : null}
				</Box>
			</JoyLink>

			<JoyLink
				component={NextLink}
				href="/landing"
				level="body-sm"
				fontWeight={600}
				sx={{ color: 'rgba(255,255,255,0.88)' }}
			>
				Home
			</JoyLink>
		</Sheet>
	);
}
