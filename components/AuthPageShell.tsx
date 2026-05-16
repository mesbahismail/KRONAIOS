'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import AuthTopBar from '@/components/AuthTopBar';

type AuthPageShellProps = {
	children: React.ReactNode;
	topBarTitle?: string;
};

export default function AuthPageShell({
	children,
	topBarTitle,
}: AuthPageShellProps) {
	return (
		<Box
			sx={{
				position: 'relative',
				minHeight: '100dvh',
				width: '100%',
				maxWidth: '100%',
				overflowX: 'hidden',
				overflowY: 'auto',
				background: 'var(--krona-bg-gradient)',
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
					minHeight:
						'calc(100dvh - var(--krona-top-height, 60px) - var(--krona-top-gap, 24px) - 48px)',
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
