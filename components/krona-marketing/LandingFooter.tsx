'use client';

import * as React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import KronaSocialLinks from '@/components/KronaSocialLinks';
import {
	LANDING_NAV_LOGO_SIZE,
	landingContainerClass,
	landingLogoSrc,
	landingWordmarkSize,
} from './landingLayout';
import { LEMON_AFFILIATE_URL } from '@/lib/lemonsqueezyConfig';

/** Same wordmark as the nav, scaled +20%. */
const FOOTER_LOGO_SIZE = landingWordmarkSize(
	Math.round(LANDING_NAV_LOGO_SIZE.height * 1.2),
);

export default function LandingFooter() {
	return (
		<footer className="mt-auto w-full bg-transparent py-10">
			<div className={`${landingContainerClass} flex flex-col items-center gap-6 text-center`}>
				<Link href="/" className="inline-flex items-center no-underline" aria-label="Krona home">
					<Logo
						src={landingLogoSrc()}
						variant="marketing"
						width={FOOTER_LOGO_SIZE.width}
						height={FOOTER_LOGO_SIZE.height}
					/>
				</Link>

				<KronaSocialLinks variant="landing" />

				<nav
					aria-label="Footer"
					className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm"
				>
					<a
						href={LEMON_AFFILIATE_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="text-[var(--km-text-muted)] no-underline hover:text-[var(--km-text)]"
					>
						Affiliate program
					</a>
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
				</nav>

				<p className="text-xs text-[var(--km-text-muted)]">
					© 2026 Krona. All rights reserved.
				</p>
			</div>
		</footer>
	);
}
