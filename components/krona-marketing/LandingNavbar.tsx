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

const mobileNavLink =
	'block rounded-xl px-4 py-3 text-base font-medium text-[var(--km-text)] no-underline transition hover:bg-[var(--km-surface-hover)]';

const SCROLL_THRESHOLD_PX = 12;

/** Mobile menu only — desktop center links removed for a cleaner web nav. */
const MOBILE_NAV_ITEMS = [
	{ href: '#features', label: 'Features' },
	{ href: '#faq', label: 'FAQ' },
] as const;

export default function LandingNavbar() {
	const navRef = React.useRef<HTMLElement>(null);
	const [menuOpen, setMenuOpen] = React.useState(false);

	React.useEffect(() => {
		const nav = navRef.current;
		if (!nav) return;

		let ticking = false;
		let lastScrolled = false;

		const update = () => {
			ticking = false;
			const y =
				window.scrollY ||
				document.documentElement.scrollTop ||
				document.body.scrollTop ||
				0;
			const scrolled = y > SCROLL_THRESHOLD_PX;
			if (scrolled === lastScrolled) return;
			lastScrolled = scrolled;
			nav.classList.toggle('krona-landing-nav--scrolled', scrolled);
		};

		const onScroll = () => {
			if (ticking) return;
			ticking = true;
			window.requestAnimationFrame(update);
		};

		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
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
			ref={navRef}
			className="krona-landing-nav sticky top-0 z-50 w-full"
		>
			<div className={`${landingContainerClass} krona-landing-nav-row`}>
				<Link href="/" className="krona-marketing-wordmark" aria-label="Krona home">
					<Logo
						src={landingLogoSrc()}
						variant="marketing"
						width={LANDING_NAV_LOGO_SIZE.width}
						height={LANDING_NAV_LOGO_SIZE.height}
					/>
				</Link>

				<div className="krona-landing-nav-actions">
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
							Create free account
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
						{MOBILE_NAV_ITEMS.map((item) => (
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
							Create free account
							<ArrowRight size={16} aria-hidden />
						</Link>
					</div>
				</div>
			</div>
		</header>
	);
}
