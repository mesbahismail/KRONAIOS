'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import Background from '@/components/Background';
import AuthTopBar from '@/components/AuthTopBar';

type AuthPageShellProps = {
	children: React.ReactNode;
	/** Optional subtitle next to KRONA in the top bar */
	topBarTitle?: string;
};

/**
 * Shared full-page shell for login / sign-in: timer-style #111 background, fixed logo bar, scrollable main.
 */
export default function AuthPageShell({
	children,
	topBarTitle,
}: AuthPageShellProps) {
	return (
		<Box
			className="dark"
			sx={{
				position: 'relative',
				minHeight: '100dvh',
				width: '100%',
				maxWidth: '100%',
				overflowX: 'hidden',
				overflowY: 'auto',
				bgcolor: '#111111',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Background />
			<AuthTopBar title={topBarTitle} />
			<Box
				component="main"
				sx={{
					position: 'relative',
					zIndex: 1,
					flex: 1,
					width: '100%',
					maxWidth: '100%',
					minWidth: 0,
					minHeight: 'calc(100dvh - var(--krona-top-height, 60px) - var(--krona-top-gap, 24px) - 48px)',
					boxSizing: 'border-box',
					pt: 'calc(var(--krona-top-height, 60px) + var(--krona-top-gap, 24px))',
					pb: { xs: 4, md: 6 },
					px: { xs: 2, sm: 3 },
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				{children}
			</Box>
		</Box>
	);
}
