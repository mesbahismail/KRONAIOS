'use client';

import * as React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import KronaSocialLinks from '@/components/KronaSocialLinks';

export default function KronaFooter() {
	return (
		<footer className="mt-auto w-full border-t border-[var(--krona-surface-border)] px-4 py-10 sm:px-6">
			<div className="mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
				<Link href="/landing" className="inline-flex items-center gap-2 no-underline">
					<Logo width={36} height={36} variant="app" />
					<span className="text-lg font-bold tracking-wide text-[var(--krona-text)]">
						Krona
					</span>
				</Link>

				<KronaSocialLinks variant="app" />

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
