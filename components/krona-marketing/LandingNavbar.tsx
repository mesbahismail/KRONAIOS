'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';
import Logo from '@/components/Logo';
import {
	LANDING_NAV_LOGO_SIZE,
	landingContainerClass,
	landingLogoSrc,
} from './landingLayout';
import { ThemeToggleButton, useMarketingTheme } from './MarketingThemeShell';

const navLink =
	'text-sm font-medium text-[var(--km-text-muted)] transition hover:text-[var(--km-text)]';

const mobileNavLink =
	'block rounded-xl px-4 py-3 text-base font-medium text-[var(--km-text)] no-underline transition hover:bg-[var(--km-surface-hover)]';

const SCROLL_THRESHOLD_PX = 12;

const NAV_ITEMS = [
	{ href: '#reviews', label: 'Reviews' },
	{ href: '#features', label: 'Features' },
	{ href: '#faq', label: 'FAQ' },
] as const;

export default function LandingNavbar() {
	const { theme } = useMarketingTheme();
	const [scrolled, setScrolled] = React.useState(false);
	const [menuOpen, setMenuOpen] = React.useState(false);

	React.useEffect(() => {
		const onScroll = () => {
			const y =
				window.scrollY ||
				document.documentElement.scrollTop ||
				document.body.scrollTop ||
				0;
			setScrolled(y > SCROLL_THRESHOLD_PX);
		};

		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		document.addEventListener('scroll', onScroll, { passive: true, capture: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			document.removeEventListener('scroll', onScroll, true);
		};
	}, []);

	React.useEffect(() => {
		document.body.style.overflow = menuOpen ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	}, [menuOpen]);

	const closeMenu = () => setMenuOpen(false);

	return (
		<header
			className={`krona-landing-nav ${scrolled ? 'krona-landing-nav--scrolled' : ''}`}
		>
			<div className={`${landingContainerClass} krona-landing-nav-row`}>
				<Link href="/landing" className="krona-marketing-wordmark" aria-label="Krona home">
					<Logo
						src={landingLogoSrc(theme)}
						variant="marketing"
						width={LANDING_NAV_LOGO_SIZE.width}
						height={LANDING_NAV_LOGO_SIZE.height}
					/>
				</Link>

				<nav className="krona-landing-nav-links">
					{NAV_ITEMS.map((item) => (
						<a key={item.href} href={item.href} className={navLink}>
							{item.label}
						</a>
					))}
				</nav>

				<div className="krona-landing-nav-actions">
					<ThemeToggleButton />
					<div className="krona-landing-nav-action-group">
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
							Build Your Workspace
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

				<button
					type="button"
					className="krona-landing-mobile-menu-btn"
					aria-expanded={menuOpen}
					aria-controls="krona-landing-mobile-menu"
					aria-label={menuOpen ? 'Close menu' : 'Open menu'}
					onClick={() => setMenuOpen((open) => !open)}
				>
					{menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
				</button>
			</div>

			<div
				id="krona-landing-mobile-menu"
				className={`krona-landing-mobile-menu lg:hidden ${menuOpen ? 'krona-landing-mobile-menu--open' : ''}`}
				aria-hidden={!menuOpen}
			>
				<div className={`${landingContainerClass} py-4`}>
					<nav className="flex flex-col gap-1" aria-label="Mobile">
						{NAV_ITEMS.map((item) => (
							<a
								key={item.href}
								href={item.href}
								className={mobileNavLink}
								onClick={closeMenu}
							>
								{item.label}
							</a>
						))}
					</nav>

					<div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--km-border)] px-4 py-3">
						<span className="text-sm font-medium text-[var(--km-text-muted)]">Theme</span>
						<ThemeToggleButton />
					</div>

					<div className="mt-4 flex flex-col gap-3">
						<Link
							href="/signin/password_signin"
							className="krona-landing-btn krona-landing-cta-full w-full py-3 text-sm"
							onClick={closeMenu}
						>
							Log in
						</Link>
						<Link
							href="/signin/signup"
							className="krona-btn-gradient krona-landing-cta-full inline-flex w-full items-center justify-center gap-2 py-3.5 text-sm"
							onClick={closeMenu}
						>
							Build Your Workspace
							<ArrowRight size={16} aria-hidden />
						</Link>
					</div>
				</div>
			</div>
		</header>
	);
}
