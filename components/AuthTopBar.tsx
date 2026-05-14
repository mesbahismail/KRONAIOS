'use client';

import * as React from 'react';
import { Box, Typography, Link as JoyLink } from '@mui/joy';
import NextLink from 'next/link';
import { ThemeToggleButton } from '@/components/krona-marketing/MarketingThemeShell';

type AuthTopBarProps = {
	title?: string;
};

export default function AuthTopBar({ title }: AuthTopBarProps) {
	return (
		<Box
			component="header"
			className="krona-glass-nav"
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				px: { xs: 2, sm: '36px' },
				py: 0,
				height: 'var(--krona-top-height, 60px)',
				minHeight: 'var(--krona-top-height, 60px)',
				maxHeight: 'var(--krona-top-height, 60px)',
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				zIndex: 1300,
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
					color: 'var(--km-text)',
					'&:hover': { opacity: 0.92 },
				}}
			>
				<span
					className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white"
					style={{
						background: 'var(--km-gradient)',
					}}
				>
					K
				</span>
				<Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
					<Typography
						level="title-lg"
						sx={{
							fontFamily: "'Poppins', Poppins, sans-serif",
							fontWeight: 700,
							letterSpacing: '0.5px',
							color: 'var(--km-text)',
							fontSize: { xs: 18, sm: 20 },
						}}
					>
						Krona
					</Typography>
					{title ? (
						<Typography
							level="body-md"
							sx={{
								color: 'var(--km-text-muted)',
								fontWeight: 500,
								display: { xs: 'none', sm: 'inline' },
							}}
						>
							· {title}
						</Typography>
					) : null}
				</Box>
			</JoyLink>

			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
				<ThemeToggleButton />
				<JoyLink
					component={NextLink}
					href="/landing"
					level="body-sm"
					fontWeight={600}
					sx={{ color: 'var(--km-text-muted)', '&:hover': { color: 'var(--km-text)' } }}
				>
					Home
				</JoyLink>
			</Box>
		</Box>
	);
}
