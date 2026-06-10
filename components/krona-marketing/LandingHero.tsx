'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CircleCheck, Play } from 'lucide-react';
import { landingContainerClass } from './landingLayout';
import { HeroDashboardMockup } from './mockups';
import { ThemeToggleButton } from './MarketingThemeShell';
import LandingDemoModal from './LandingDemoModal';

const motionViewport = { once: true, margin: '-40px' as const };
const motionEase = [0.22, 1, 0.36, 1] as const;

const TRUST_ITEMS = [
	'7-day free trial',
	'Full workspace access',
	'Cancel anytime',
] as const;

export default function LandingHero() {
	const [demoOpen, setDemoOpen] = React.useState(false);

	return (
		<section className="relative overflow-hidden">
			<div
				className="pointer-events-none absolute -left-40 top-20 h-[420px] w-[420px] rounded-full opacity-20 blur-3xl"
				style={{ background: 'radial-gradient(circle, #6320de 0%, transparent 70%)' }}
			/>
			<div
				className="pointer-events-none absolute -right-32 top-40 h-[380px] w-[380px] rounded-full opacity-15 blur-3xl"
				style={{ background: 'radial-gradient(circle, #00bdd3 0%, transparent 70%)' }}
			/>

			<div className={`${landingContainerClass} relative py-12 sm:py-16 lg:py-20`}>
				<div className="mb-6 flex justify-end md:hidden">
					<ThemeToggleButton />
				</div>

				<div className="krona-landing-hero-split">
					<motion.div
						className="krona-landing-hero-copy-col min-w-0"
						initial={{ opacity: 0, y: 24 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={motionViewport}
						transition={{ duration: 0.55, ease: motionEase }}
					>
						<span className="krona-landing-badge">All-in-one workspace</span>

						<h1 className="mt-5 text-[1.75rem] font-extrabold leading-[1.15] tracking-tight text-[var(--km-text)] sm:text-4xl lg:text-[2.5rem] xl:text-[2.75rem]">
							Run your freelance business{' '}
							<span className="krona-gradient-text">in one place</span>
						</h1>

						<p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--km-text-muted)] sm:text-[1.0625rem]">
							Krona helps freelancers and creators manage tasks, invoices, notes, and work
							sessions from one clean dashboard.
						</p>

						<div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
							<Link
								href="/signin/signup"
								className="krona-btn-gradient inline-flex items-center gap-2 px-7 py-3.5 text-base"
							>
								Start 7 Days Free Trial
								<ArrowRight size={18} aria-hidden />
							</Link>
							<button
								type="button"
								onClick={() => setDemoOpen(true)}
								className="krona-landing-btn inline-flex items-center gap-2 px-6 py-3.5 text-base"
							>
								<Play size={18} aria-hidden className="fill-current opacity-80" />
								Watch Demo
							</button>
						</div>

						<ul className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
							{TRUST_ITEMS.map((item) => (
								<li
									key={item}
									className="flex items-center gap-2 text-sm text-[var(--km-text-muted)]"
								>
									<CircleCheck
										size={16}
										className="shrink-0 text-[#534fff]"
										aria-hidden
									/>
									{item}
								</li>
							))}
						</ul>
					</motion.div>

					<motion.div
						className="krona-landing-hero-mockup-col min-w-0"
						initial={{ opacity: 0, y: 28 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={motionViewport}
						transition={{ duration: 0.6, delay: 0.08, ease: motionEase }}
					>
						<HeroDashboardMockup />
					</motion.div>
				</div>
			</div>
			<LandingDemoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
		</section>
	);
}
