'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CircleCheck, Play, Star } from 'lucide-react';
import { landingContainerClass } from './landingLayout';
import { HeroDashboardMockup } from './mockups';
import LandingDemoModal from './LandingDemoModal';

const motionEase = [0.22, 1, 0.36, 1] as const;

const TRUST_ITEMS = [
	'Free to use',
	'Loved by remote workers',
	'Modern and clean design',
] as const;

export default function LandingHero() {
	const [promoOpen, setPromoOpen] = React.useState(false);

	return (
		<section className="relative overflow-x-clip">
			<div className={`${landingContainerClass} relative pt-0 pb-12 sm:pt-0 sm:pb-16 lg:pt-2 lg:pb-20`}>
				<div className="krona-landing-hero-split">
					<motion.div
						className="krona-landing-hero-copy relative flex min-w-0 flex-col"
						initial={{ opacity: 0, y: 24 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.55, ease: motionEase }}
					>
						{/* Ambient light behind hero copy only */}
						<div
							className="pointer-events-none absolute -left-24 -top-16 h-[240px] w-[240px] rounded-full opacity-15 blur-2xl sm:h-[320px] sm:w-[320px]"
							aria-hidden
							style={{ background: 'radial-gradient(circle, #6320de 0%, transparent 70%)' }}
						/>

						<div className="krona-landing-hero-rating relative order-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
							<div
								className="flex items-center gap-0.5"
								aria-label="Rated 5 out of 5 stars"
							>
								{Array.from({ length: 5 }).map((_, index) => (
									<Star
										key={index}
										size={16}
										className="fill-[var(--km-star)] text-[var(--km-star)]"
										aria-hidden
									/>
								))}
							</div>
							<p className="text-sm text-[var(--krona-accent)]">
								&ldquo;It&apos;s really magical to see all my work in one
								place.&rdquo;
							</p>
						</div>

						<h1 className="krona-landing-hero-title relative order-2 mt-5 text-[calc(1.75rem+8px)] font-extrabold leading-[1.15] tracking-tight text-[var(--km-text)] sm:text-[calc(2.25rem+8px)] lg:text-[calc(2.5rem+8px)] xl:text-[calc(2.75rem+8px)]">
							<span className="block">Stay Organized.</span>
							<span className="block">Stay Focused.</span>
							<span className="krona-gradient-text block">Get More Done.</span>
						</h1>

						<p className="krona-landing-hero-lead relative order-5 mt-8 max-w-xl text-[1.0625rem] font-semibold leading-[1.5] text-[var(--km-text)] lg:order-3 lg:mt-3">
							Krona helps you manage your daily workload by bringing your
							projects, tasks, focus time, and more into one organized workspace.
						</p>

						<p className="krona-landing-hero-support relative order-6 mt-6 max-w-xl text-[calc(1.0625rem-2px)] leading-[1.625] font-normal text-[var(--km-text-muted)] lg:order-4">
							Set up projects, run focus sessions, and keep deadlines in view. And
							more with Krona. Sign up for free and take control of your work
							today!
						</p>

						<div className="krona-landing-hero-actions relative order-3 mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 lg:order-5">
							<Link
								href="/signin/signup"
								className="krona-btn-gradient krona-landing-cta-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base"
							>
								Create free account
								<ArrowRight size={18} aria-hidden />
							</Link>
							<button
								type="button"
								onClick={() => setPromoOpen(true)}
								className="krona-landing-btn krona-landing-cta-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base"
							>
								<Play size={18} aria-hidden className="fill-current opacity-80" />
								See how it works
							</button>
						</div>

						<ul className="krona-landing-hero-trust relative order-7 mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6 lg:order-6">
							{TRUST_ITEMS.map((item) => (
								<li
									key={item}
									className="flex items-center gap-2 text-sm text-[var(--km-text-muted)]"
								>
									<CircleCheck
										size={16}
										className="shrink-0 text-[var(--krona-accent)]"
										aria-hidden
									/>
									{item}
								</li>
							))}
						</ul>

						{/* Mobile only: image before lead/support/trust */}
						<div className="krona-landing-hero-mockup-mobile relative order-4 mt-8 lg:hidden">
							<HeroDashboardMockup variant="mobile" />
						</div>
					</motion.div>

					{/* Desktop / large: mockup in side column */}
					<motion.div
						className="krona-landing-hero-mockup-col hidden min-w-0 lg:block"
						initial={{ opacity: 0, y: 28 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.6, delay: 0.08, ease: motionEase }}
					>
						<HeroDashboardMockup variant="desktop" />
					</motion.div>
				</div>
			</div>

			<LandingDemoModal open={promoOpen} onClose={() => setPromoOpen(false)} />
		</section>
	);
}
