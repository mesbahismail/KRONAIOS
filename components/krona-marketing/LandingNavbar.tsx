'use client';

import * as React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import {
	LANDING_NAV_LOGO_SIZE,
	landingContainerClass,
	landingLogoSrc,
} from './landingLayout';
import { ThemeToggleButton, useMarketingTheme } from './MarketingThemeShell';

const navLink =
	'text-sm font-medium text-[var(--km-text-muted)] transition hover:text-[var(--km-text)]';

const SCROLL_THRESHOLD_PX = 12;

export default function LandingNavbar() {
	const { theme } = useMarketingTheme();
	const [scrolled, setScrolled] = React.useState(false);

	React.useEffect(() => {
		const onScroll = () => {
			setScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
		};

		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	return (
		<header
			className={`krona-landing-nav ${scrolled ? 'krona-landing-nav--scrolled' : ''}`}
		>
			<div
				className={`${landingContainerClass} flex h-[72px] items-center justify-between gap-4`}
			>
				<Link href="/landing" className="krona-marketing-wordmark" aria-label="Krona home">
					<Logo
						src={landingLogoSrc(theme)}
						variant="marketing"
						width={LANDING_NAV_LOGO_SIZE.width}
						height={LANDING_NAV_LOGO_SIZE.height}
					/>
				</Link>

				<nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex">
					<a href="#reviews" className={navLink}>
						Reviews
					</a>
					<a href="#features" className={navLink}>
						Features
					</a>
					<a href="#faq" className={navLink}>
						FAQ
					</a>
				</nav>

				<div className="flex items-center gap-2 sm:gap-9">
					<ThemeToggleButton className="hidden sm:inline-flex" />
					<div className="flex items-center gap-1 sm:gap-[18px]">
						<Link
							href="/signin/password_signin"
							className="krona-landing-btn krona-landing-nav-btn hidden px-5 text-sm sm:inline-flex"
						>
							Log in
						</Link>
						<Link
							href="/signin/signup"
							className="krona-btn-gradient krona-landing-nav-btn inline-flex items-center gap-2 px-5 text-sm"
						>
							Start 7 Days Free Trial
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
								<path
									d="M5 12h14M13 6l6 6-6 6"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
						</Link>
					</div>
				</div>
			</div>
		</header>
	);
}
