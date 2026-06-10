'use client';

import * as React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import { landingContainerClass } from './landingLayout';
import { ThemeToggleButton } from './MarketingThemeShell';

const navLink =
	'text-sm font-medium text-[var(--km-text-muted)] transition hover:text-[var(--km-text)]';

const SCROLL_THRESHOLD_PX = 12;

export default function LandingNavbar() {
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
				<Link href="/landing" className="flex shrink-0 items-center gap-2">
					<Logo width={32} height={32} variant="marketing" />
					<span className="text-lg font-bold tracking-tight text-[var(--km-text)]">Krona</span>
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
					<Link
						href="/signin/password_signin"
						className="krona-landing-btn hidden px-5 py-2.5 text-sm sm:inline-flex"
					>
						Log in
					</Link>
					<Link
						href="/signin/signup"
						className="krona-btn-gradient inline-flex items-center gap-2 px-5 py-2.5 text-sm"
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
		</header>
	);
}
