'use client';

import * as React from 'react';
import Link from 'next/link';
import { Github, Linkedin } from 'lucide-react';
import Logo from '@/components/Logo';
import { landingContainerClass } from './landingLayout';

function SocialLink({
	href,
	label,
	children,
}: {
	href: string;
	label: string;
	children: React.ReactNode;
}) {
	return (
		<a
			href={href}
			aria-label={label}
			className="krona-landing-btn h-10 w-10 p-0 text-[var(--km-text-muted)] hover:text-[var(--km-text)]"
		>
			{children}
		</a>
	);
}

export default function LandingFooter() {
	return (
		<footer className="mt-auto w-full border-t border-[var(--km-border)] py-10">
			<div className={`${landingContainerClass} flex flex-col items-center gap-6 text-center`}>
				<Link href="/landing" className="inline-flex items-center gap-2 no-underline">
					<Logo width={36} height={36} gradient />
					<span className="text-lg font-bold tracking-wide text-[var(--km-text)]">
						Krona
					</span>
				</Link>

				<div className="flex items-center gap-3">
					<SocialLink href="https://x.com" label="X (Twitter)">
						<svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
							<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
						</svg>
					</SocialLink>
					<SocialLink href="https://linkedin.com" label="LinkedIn">
						<Linkedin size={16} />
					</SocialLink>
					<SocialLink href="https://github.com" label="GitHub">
						<Github size={16} />
					</SocialLink>
				</div>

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
