'use client';

import * as React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import KronaSocialLinks from '@/components/KronaSocialLinks';
import {
	landingContainerClass,
	landingLogoSrc,
	landingWordmarkSize,
} from './landingLayout';
import { useMarketingTheme } from './MarketingThemeShell';

const FOOTER_LOGO_SIZE = landingWordmarkSize(36);

export default function LandingFooter() {
	const { theme } = useMarketingTheme();

	return (
		<footer className="mt-auto w-full border-t border-[var(--km-border)] py-10">
			<div className={`${landingContainerClass} flex flex-col items-center gap-6 text-center`}>
				<Link href="/landing" className="inline-flex items-center no-underline">
					<Logo
						src={landingLogoSrc(theme)}
						variant="marketing"
						width={FOOTER_LOGO_SIZE.width}
						height={FOOTER_LOGO_SIZE.height}
						className="krona-landing-wordmark"
					/>
				</Link>

				<KronaSocialLinks variant="landing" />

				<nav
					aria-label="Legal"
					className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm"
				>
					<Link
						href="/terms"
						className="text-[var(--km-text-muted)] no-underline hover:text-[var(--km-text)]"
					>
						Terms of Service
					</Link>
					<Link
						href="/privacy"
						className="text-[var(--km-text-muted)] no-underline hover:text-[var(--km-text)]"
					>
						Privacy Policy
					</Link>
					<Link
						href="/refund"
						className="text-[var(--km-text-muted)] no-underline hover:text-[var(--km-text)]"
					>
						Refund Policy
					</Link>
				</nav>

				<p className="text-xs text-[var(--km-text-muted)]">
					© 2026 Krona. All rights reserved.
				</p>
			</div>
		</footer>
	);
}
