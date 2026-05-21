'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { landingContainerClass } from './landingLayout';
import { FeatureVisual } from './mockups';

const FEATURES = [
	{
		emoji: '⏱️',
		title: 'PromoFocus Timer',
		body: 'Lock in, block distractions, and build laser focus sessions.\nWork in deep cycles — rest smart, not guilty.',
	},
	{
		emoji: '📋',
		title: 'Tasks & Projects',
		body: 'Keep your work organized, clear, and moving.\nFrom quick to-dos to big projects — all tracked, all synced.',
	},
	{
		emoji: '📅',
		title: 'Healthy Schedule',
		body: 'Design your ideal workday.\nKrona tracks your rhythm, keeps you accountable, and helps you build lasting habits.',
	},
	{
		emoji: '📝',
		title: 'Sticky Notes',
		body: 'Your digital desk. Write, drag, and stick what matters most — fast and easy.',
	},
	{
		emoji: '📈',
		title: 'Performance Tracking',
		body: 'See your growth in real time — weekly, monthly, quarterly, yearly.\nUnderstand your consistency and progress like never before.',
	},
];

export default function LandingFeatures() {
	return (
		<section id="features" className="scroll-mt-24 py-20">
			<div className={landingContainerClass}>
				<motion.div
					className="mx-auto max-w-2xl text-center"
					initial={{ opacity: 0, y: 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
				>
					<h2 className="text-3xl font-bold tracking-tight text-[var(--km-text)] sm:text-4xl">
						What Makes Krona Different
					</h2>
					<p className="mt-4 text-lg text-[var(--km-text-muted)]">
						Built for Freelancers, Remote Workers & Indie Creators
					</p>
				</motion.div>

				<div className="mt-20 space-y-24 lg:space-y-32">
					{FEATURES.map((f, i) => {
						const reverse = i % 2 === 1;
						return (
							<motion.div
								key={f.title}
								className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
								initial={{ opacity: 0, y: 28 }}
								whileInView={{ opacity: 1, y: 0 }}
								viewport={{ once: true, margin: '-80px' }}
								transition={{ duration: 0.55, delay: 0.05 }}
							>
								<div className={reverse ? 'lg:order-2' : ''}>
									<h3 className="flex items-center gap-2.5 text-2xl font-bold text-[var(--km-text)] sm:text-3xl">
										<span className="text-[1.75rem] leading-none sm:text-[2rem]" aria-hidden>
											{f.emoji}
										</span>
										{f.title}
									</h3>
									<p className="mt-4 whitespace-pre-line text-base leading-relaxed text-[var(--km-text-muted)] sm:text-lg">
										{f.body}
									</p>
									<Link
										href="/signin/signup"
										className="krona-btn-gradient mt-8 px-7 py-3 text-sm"
									>
										Start free trial
									</Link>
								</div>
								<div className={reverse ? 'lg:order-1' : ''}>
									<FeatureVisual variant={i} />
								</div>
							</motion.div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
