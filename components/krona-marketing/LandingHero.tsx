'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, CircleCheck, Star } from 'lucide-react';
import { landingContainerClass } from './landingLayout';
import { HeroDashboardMockup } from './mockups';

const motionEase = [0.22, 1, 0.36, 1] as const;

const TRUST_ITEMS = [
	'7-day free trial',
	'Full workspace access',
	'Cancel anytime',
] as const;

export default function LandingHero() {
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
				<div className="krona-landing-hero-split">
					<motion.div
						className="krona-landing-hero-copy-top min-w-0"
						initial={{ opacity: 0, y: 24 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.55, ease: motionEase }}
					>
						<div className="krona-landing-hero-rating flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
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
							<p className="text-sm text-[var(--km-text-muted)]">
								&ldquo;One tab instead of four—finally.&rdquo;
							</p>
						</div>

						<h1 className="mt-5 text-[1.75rem] font-extrabold leading-[1.15] tracking-tight text-[var(--km-text)] sm:text-4xl lg:text-[2.5rem] xl:text-[2.75rem]">
							Get more done everyday
						</h1>

						<p className="mt-4 max-w-xl text-[18px] font-semibold leading-relaxed text-white sm:text-[19px]">
							Krona is a powerful tool that helps you organize your work, focus
							better, and get more done.
						</p>
					</motion.div>

					<motion.div
						className="krona-landing-hero-mockup-col min-w-0"
						initial={{ opacity: 0, y: 28 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.6, delay: 0.08, ease: motionEase }}
					>
						<HeroDashboardMockup />
					</motion.div>

					<motion.div
						className="krona-landing-hero-copy-bottom min-w-0"
						initial={{ opacity: 0, y: 24 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.55, delay: 0.04, ease: motionEase }}
					>
						<p className="max-w-xl text-base leading-relaxed text-[var(--km-text-muted)] sm:text-[1.0625rem] lg:mt-3">
							Plan projects, manage tasks, capture notes, track work sessions,
							monitor deadlines, and stay focused—without switching between multiple
							apps.
						</p>

						<div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
							<Link
								href="/signin/signup"
								className="krona-btn-gradient krona-landing-cta-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base"
							>
								Start 7 Days Free Trial
								<ArrowRight size={18} aria-hidden />
							</Link>
						</div>

						<ul className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6">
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
					</motion.div>
				</div>
			</div>
		</section>
	);
}
