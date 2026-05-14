'use client';

import * as React from 'react';
import Link from 'next/link';
import { ThemeToggleButton } from './MarketingThemeShell';

const navLink =
	'text-sm font-medium text-[var(--km-text-muted)] transition hover:text-[var(--km-text)]';

export default function LandingNavbar() {
	const [scrolled, setScrolled] = React.useState(false);

	React.useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 12);
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	return (
		<header
			className={`krona-glass-nav fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
				scrolled ? 'shadow-lg' : ''
			}`}
		>
			<div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
				<Link href="/landing" className="flex shrink-0 items-center gap-2">
					<span
						className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white shadow-md"
						style={{ background: 'var(--km-gradient)' }}
					>
						K
					</span>
					<span className="text-lg font-bold tracking-tight text-[var(--km-text)]">Krona</span>
				</Link>

				<nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-10 md:flex">
					<a href="#features" className={navLink}>
						Features
					</a>
					<a href="#reviews" className={navLink}>
						Reviews
					</a>
					<a href="#faq" className={navLink}>
						FAQs
					</a>
				</nav>

				<div className="flex items-center gap-2 sm:gap-3">
					<ThemeToggleButton className="hidden sm:inline-flex" />
					<Link
						href="/signin/password_signin"
						className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[var(--km-text)] transition hover:bg-[var(--km-surface)] sm:inline-block"
					>
						Login
					</Link>
					<Link
						href="/signin/signup"
						className="krona-btn-gradient inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm"
					>
						Get Started
					</Link>
				</div>
			</div>
		</header>
	);
}
