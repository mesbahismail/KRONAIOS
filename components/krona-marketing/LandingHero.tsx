'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { HeroDashboardMockup } from './mockups';
import { ThemeToggleButton } from './MarketingThemeShell';

export default function LandingHero() {
	return (
		<section className="relative overflow-hidden pt-[72px]">
			<div
				className="pointer-events-none absolute -left-40 top-20 h-[420px] w-[420px] rounded-full opacity-30 blur-3xl"
				style={{ background: 'radial-gradient(circle, #6320de 0%, transparent 70%)' }}
			/>
			<div
				className="pointer-events-none absolute -right-32 top-40 h-[380px] w-[380px] rounded-full opacity-25 blur-3xl"
				style={{ background: 'radial-gradient(circle, #00bdd3 0%, transparent 70%)' }}
			/>

			<div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
				<div className="md:hidden">
					<ThemeToggleButton />
				</div>

				<motion.div
					initial={{ opacity: 0, y: 24 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true, margin: '-40px' }}
					transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
				>
					<h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--km-text)] sm:text-5xl lg:text-[3.25rem] xl:text-6xl">
						You&apos;re in
						<br />
						<span className="krona-gradient-text">THE ZONE</span>
						<br />
						now!
					</h1>
					<p className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--km-text-muted)] sm:text-xl">
						You juggle deadlines, clients, invoices, and creative blocks.
						<br />
						<span className="font-medium text-[var(--km-text)]">Krona brings it all together!</span>
					</p>
					<div className="mt-8 flex flex-wrap items-center gap-4">
						<Link
							href="/signin/signup"
							className="krona-btn-gradient inline-flex rounded-full px-8 py-3.5 text-base"
						>
							Get Started
						</Link>
						<Link
							href="/signin/password_signin"
							className="rounded-full border border-[var(--km-border)] bg-[var(--km-surface)] px-6 py-3.5 text-base font-semibold text-[var(--km-text)] transition hover:bg-[var(--km-surface-hover)]"
						>
							Login
						</Link>
					</div>
					<p className="mt-8 text-sm italic text-[var(--km-text-muted)]">
						“It helped me improve a mile away!”
					</p>
				</motion.div>

				<motion.div
					className="flex justify-center lg:justify-end"
					initial={{ opacity: 0, y: 28 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true, margin: '-40px' }}
					transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
				>
					<HeroDashboardMockup />
				</motion.div>
			</div>
		</section>
	);
}
