'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import AuthTopBar from '@/components/AuthTopBar';
import LandingFooter from '@/components/krona-marketing/LandingFooter';

type AuthPageShellProps = {
	children: React.ReactNode;
};

export default function AuthPageShell({ children }: AuthPageShellProps) {
	return (
		<Box
			sx={{
				position: 'relative',
				minHeight: '100dvh',
				width: '100%',
				maxWidth: '100%',
				overflowX: 'hidden',
				background: '#060310',
				backgroundAttachment: 'fixed',
				color: 'var(--km-text)',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Box
				sx={{
					pointerEvents: 'none',
					position: 'fixed',
					inset: 0,
					zIndex: 0,
					opacity: 0.5,
					background:
						'radial-gradient(600px 400px at 15% 10%, rgba(99,32,222,0.12), transparent), radial-gradient(500px 360px at 90% 20%, rgba(0,189,211,0.1), transparent)',
				}}
			/>
			<AuthTopBar />
			<Box
				component="main"
				sx={{
					position: 'relative',
					zIndex: 1,
					flex: 1,
					width: '100%',
					maxWidth: '100%',
					minWidth: 0,
					minHeight: 0,
					boxSizing: 'border-box',
					/* Center the auth card between logo and footer; 120px clearance each side. */
					pt: '120px',
					pb: '120px',
					px: { xs: '16px', sm: 3 },
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					overflowY: 'auto',
				}}
			>
				{children}
			</Box>
			<Box sx={{ position: 'relative', zIndex: 1, flexShrink: 0 }}>
				<LandingFooter />
			</Box>
		</Box>
	);
}
