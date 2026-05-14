'use client';

import * as React from 'react';
import Link from 'next/link';

export default function LandingFooter() {
	return (
		<footer className="border-t border-[var(--km-border)] px-4 py-14 sm:px-6 lg:px-8">
			<div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2 lg:grid-cols-4">
				<div>
					<div className="flex items-center gap-2">
						<span
							className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white"
							style={{ background: 'var(--km-gradient)' }}
						>
							K
						</span>
						<span className="text-lg font-bold text-[var(--km-text)]">Krona</span>
					</div>
					<p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--km-text-muted)]">
						The premium workspace for freelancers and creators who want focus, clarity, and
						momentum.
					</p>
				</div>
				<div>
					<p className="text-sm font-semibold text-[var(--km-text)]">Navigate</p>
					<ul className="mt-4 space-y-2 text-sm text-[var(--km-text-muted)]">
						<li>
							<a href="#features" className="transition hover:text-[var(--km-text)]">
								Features
							</a>
						</li>
						<li>
							<a href="#reviews" className="transition hover:text-[var(--km-text)]">
								Reviews
							</a>
						</li>
						<li>
							<a href="#faq" className="transition hover:text-[var(--km-text)]">
								FAQs
							</a>
						</li>
					</ul>
				</div>
				<div>
					<p className="text-sm font-semibold text-[var(--km-text)]">Account</p>
					<ul className="mt-4 space-y-2 text-sm text-[var(--km-text-muted)]">
						<li>
							<Link href="/signin/password_signin" className="transition hover:text-[var(--km-text)]">
								Login
							</Link>
						</li>
						<li>
							<Link href="/signin/signup" className="transition hover:text-[var(--km-text)]">
								Get Started
							</Link>
						</li>
					</ul>
				</div>
				<div>
					<p className="text-sm font-semibold text-[var(--km-text)]">Social</p>
					<div className="mt-4 flex gap-3">
						{['𝕏', 'in', '◆'].map((s) => (
							<span
								key={s}
								className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--km-border)] text-sm text-[var(--km-text-muted)] transition hover:border-[var(--km-text-muted)] hover:text-[var(--km-text)]"
							>
								{s}
							</span>
						))}
					</div>
				</div>
			</div>
			<p className="mx-auto mt-12 max-w-6xl text-center text-xs text-[var(--km-text-muted)]">
				© {new Date().getFullYear()} Krona. All rights reserved.
			</p>
		</footer>
	);
}
