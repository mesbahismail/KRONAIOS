'use client';

import * as React from 'react';
import { Box, IconButton } from '@mui/joy';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import Logo from '@/components/Logo';
import {
	LANDING_NAV_LOGO_SIZE,
	landingLogoSrc,
} from '@/components/krona-marketing/landingLayout';
import { ThemeToggleButton, useMarketingTheme } from '@/components/krona-marketing/MarketingThemeShell';

export default function AuthTopBar() {
	const router = useRouter();
	const pathname = usePathname();
	const { theme } = useMarketingTheme();
	const backHref = pathname?.startsWith('/subscribe') ? '/' : '/landing';

	return (
		<Box
			component="header"
			className="krona-auth-nav"
			sx={{
				display: 'grid',
				gridTemplateColumns: '1fr auto 1fr',
				alignItems: 'center',
				px: { xs: '16px', sm: '36px' },
				py: 0,
				height: 'var(--krona-top-height, 60px)',
				minHeight: 'var(--krona-top-height, 60px)',
				maxHeight: 'var(--krona-top-height, 60px)',
				position: 'relative',
				flexShrink: 0,
				zIndex: 1,
			}}
		>
			<IconButton
				size="sm"
				aria-label="Back"
				onClick={() => router.push(backHref)}
				sx={{
					justifySelf: 'start',
					borderRadius: '999px',
					color: 'var(--km-text)',
					border: '1px solid var(--km-border, rgba(255,255,255,0.22))',
					background: 'var(--km-glass-fill, rgba(255,255,255,0.06))',
					'&:hover': {
						background: 'rgba(255,255,255,0.12)',
					},
				}}
			>
				<ChevronLeft size={20} />
			</IconButton>

			<Box
				className="krona-marketing-wordmark"
				sx={{
					justifySelf: 'center',
					display: 'flex',
					alignItems: 'center',
				}}
			>
				<Logo
					src={landingLogoSrc(theme)}
					variant="marketing"
					width={LANDING_NAV_LOGO_SIZE.width}
					height={LANDING_NAV_LOGO_SIZE.height}
				/>
			</Box>

			<Box sx={{ justifySelf: 'end', display: 'flex', alignItems: 'center' }}>
				<ThemeToggleButton />
			</Box>
		</Box>
	);
}
