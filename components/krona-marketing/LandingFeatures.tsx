'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { landingContainerClass } from './landingLayout';
import { FeatureVisual } from './mockups';

const FEATURES = [
	{
		title: 'Focus Timer',
		body: 'Run structured focus sessions built for deep work—not just a countdown on your desk.\nSet work and break intervals, stay on task, and build a sustainable rhythm that protects your best hours.',
	},
	{
		title: 'Tasks & Projects',
		body: 'Keep client work, personal to-dos, and long-term projects in one organized workspace.\nPrioritize what moves the needle, track progress at a glance, and never lose sight of what is due next.',
	},
	{
		title: 'Healthy Schedule',
		body: 'Design a workday that matches how you actually operate—not an ideal you cannot maintain.\nPlan routines, protect focus blocks, and build habits that keep you consistent week after week.',
	},
	{
		title: 'Krona AI',
		body: 'Generate content, automate tasks, and get answers without leaving your workspace.\nAsk Krona AI to help you plan, write, organize, and move work forward—so you spend less time juggling tools and more time creating.',
	},
	{
		title: 'Daily Challenges',
		body: 'Create a challenge for the day, set a customized reward, and track your progress as you go.\nTurn intention into momentum—whether you are shipping client work, hitting focus targets, or building better habits.',
	},
	{
		title: 'Performance Tracking',
		body: 'Turn your work patterns into clear, actionable insight across weeks, months, and quarters.\nSee where your time goes, measure consistency, and make smarter decisions as your workload grows.',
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
					<h2 className="text-3xl font-bold leading-[1.5] tracking-tight text-[var(--km-text)] sm:text-4xl">
						Built for Freelancers, Remote Workers & Indie Creators
					</h2>
				</motion.div>

				<div className="mt-20 space-y-[7.8rem] lg:space-y-[10.4rem]">
					{FEATURES.map((f, i) => {
						const reverse = i % 2 === 1;
						return (
							<motion.div
								key={f.title}
								className={`krona-landing-feature ${reverse ? 'krona-landing-feature--reverse' : ''}`}
								initial={{ opacity: 0, y: 28 }}
								whileInView={{ opacity: 1, y: 0 }}
								viewport={{ once: true, margin: '-80px' }}
								transition={{ duration: 0.55, delay: 0.05 }}
							>
								<div className="krona-landing-feature-copy min-w-0">
									<h3 className="krona-landing-feature-title text-2xl font-bold text-[var(--km-text)] sm:text-3xl">
										{f.title}
									</h3>
									<div className="krona-landing-feature-body min-w-0">
										<p className="whitespace-pre-line krona-landing-body">
											{f.body}
										</p>
										<Link
											href="/signin/signup"
											className="krona-btn-gradient krona-landing-cta-full mt-8 inline-flex items-center justify-center gap-2 px-7 py-3 text-sm"
										>
											Start Your First Focus Session
											<ArrowRight size={16} aria-hidden />
										</Link>
									</div>
								</div>
								<div className="krona-landing-feature-visual min-w-0">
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
