'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { landingContainerClass } from './landingLayout';

const FREE_FEATURES = [
	'Tasks, projects & notes',
	'Focus timer & routine',
	'Invoices & earnings',
	'Performance insights',
] as const;

export default function LandingPricing() {
	return (
		<section id="pricing" className="scroll-mt-28 py-16 sm:py-20">
			<div className={landingContainerClass}>
				<motion.div
					className="mx-auto max-w-2xl text-center"
					initial={{ opacity: 0, y: 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
				>
					<h2 className="text-3xl font-bold tracking-tight text-[var(--km-text)] sm:text-4xl">
						Simple pricing
					</h2>
					<p className="mt-3 text-[var(--km-text-muted)]">
						Start free — upgrade only when you need more
					</p>
				</motion.div>

				<motion.div
					className="krona-landing-review-card mx-auto mt-10 max-w-md p-8 text-center"
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.45, delay: 0.05 }}
				>
					<p className="text-sm font-semibold uppercase tracking-wide text-[#534fff]">
						Free forever
					</p>
					<p className="mt-2 text-4xl font-extrabold tracking-tight text-[var(--km-text)]">
						$0
						<span className="text-lg font-medium text-[var(--km-text-muted)]">/month</span>
					</p>
					<ul className="mt-6 space-y-3 text-left">
						{FREE_FEATURES.map((feature) => (
							<li
								key={feature}
								className="flex items-center gap-2 text-sm text-[var(--km-text-muted)]"
							>
								<Check size={16} className="shrink-0 text-[#534fff]" aria-hidden />
								{feature}
							</li>
						))}
					</ul>
					<Link
						href="/signin/signup"
						className="krona-btn-gradient mt-8 w-full px-7 py-3.5 text-base"
					>
						Get Started Free
					</Link>
					<p className="mt-4 text-xs text-[var(--km-text-muted)]">
						No credit card required · Cancel anytime
					</p>
				</motion.div>
			</div>
		</section>
	);
}
