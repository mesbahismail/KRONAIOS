'use client';

import * as React from 'react';
import { Box, IconButton } from '@mui/joy';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import Logo from '@/components/Logo';
import { ThemeToggleButton } from '@/components/krona-marketing/MarketingThemeShell';

export default function AuthTopBar() {
	const router = useRouter();

	return (
		<Box
			component="header"
			className="krona-glass-nav"
			sx={{
				display: 'grid',
				gridTemplateColumns: '1fr auto 1fr',
				alignItems: 'center',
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
			<IconButton
				size="sm"
				aria-label="Back"
				onClick={() => router.push('/landing')}
				sx={{
					justifySelf: 'start',
					borderRadius: '999px',
					color: 'var(--km-text)',
					border: '1px solid rgba(255,255,255,0.22)',
					background: 'rgba(255,255,255,0.06)',
					'&:hover': { background: 'rgba(255,255,255,0.12)' },
				}}
			>
				<ChevronLeft size={20} />
			</IconButton>

			<Box
				sx={{
					justifySelf: 'center',
					display: 'flex',
					alignItems: 'center',
					gap: 1,
				}}
			>
				<Logo width={32} height={32} variant="marketing" />
			</Box>

			<Box sx={{ justifySelf: 'end', display: 'flex', alignItems: 'center' }}>
				<ThemeToggleButton />
			</Box>
		</Box>
	);
}
