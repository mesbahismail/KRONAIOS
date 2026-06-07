'use client';

import * as React from 'react';
import Link from 'next/link';
import { Github, Linkedin } from 'lucide-react';
import Logo from '@/components/Logo';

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
			className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--krona-surface-border)] bg-[var(--krona-secondary-bg)] text-[var(--krona-text-muted)] transition hover:text-[var(--krona-text)]"
		>
			{children}
		</a>
	);
}

export default function KronaFooter() {
	return (
		<footer className="mt-auto w-full border-t border-[var(--krona-surface-border)] px-4 py-10 sm:px-6">
			<div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
				<Link href="/landing" className="inline-flex items-center gap-2 no-underline">
					<Logo width={36} height={36} color="var(--krona-text)" />
					<span className="text-lg font-bold tracking-wide text-[var(--krona-text)]">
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
						className="text-[var(--krona-text-muted)] no-underline hover:text-[var(--krona-text)]"
					>
						Terms of Service
					</Link>
					<Link
						href="/privacy"
						className="text-[var(--krona-text-muted)] no-underline hover:text-[var(--krona-text)]"
					>
						Privacy Policy
					</Link>
					<Link
						href="/refund"
						className="text-[var(--krona-text-muted)] no-underline hover:text-[var(--krona-text)]"
					>
						Refund Policy
					</Link>
				</nav>

				<p className="text-xs text-[var(--krona-text-muted)]">
					© 2026 Krona. All rights reserved.
				</p>
			</div>
		</footer>
	);
}
