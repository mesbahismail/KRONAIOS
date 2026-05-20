'use client';

import { motion } from 'framer-motion';
import { landingContainerClass } from './landingLayout';

const METRICS = [
	{ id: 'users', label: '10K+', sub: 'Freelancers use Krona' },
	{ id: 'invoices', label: '$2M+', sub: 'Invoices managed' },
	{ id: 'tasks', label: '500K+', sub: 'Tasks completed' },
];

export default function LandingTrustMetrics() {
	return (
		<section className="py-16 sm:py-20">
			<div className={landingContainerClass}>
				<motion.div
					className="krona-landing-trust-panel relative w-full overflow-hidden rounded-[var(--km-radius-xl)] px-6 py-12 text-center sm:px-12 sm:py-14"
					initial={{ opacity: 0, y: 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
					style={{ background: 'var(--km-gradient)' }}
				>
					<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.18),transparent_55%)]" />
					<motion.div
						className="relative mx-auto max-w-2xl"
						initial={{ opacity: 0, y: 12 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ duration: 0.45 }}
					>
						<h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
							Trusted by freelancers & creators worldwide
						</h2>
						<p className="mt-3 text-white/85">
							Join thousands who run their business on Krona
						</p>
					</motion.div>

					<div className="krona-landing-metrics-grid relative mt-10 text-white">
						{METRICS.map((metric, index) => (
							<div key={metric.id} className="krona-landing-metric-cell">
								<p className="krona-landing-metric-value">{metric.label}</p>
								<p className="mt-2 text-sm text-white/80 sm:text-base">{metric.sub}</p>
								{index < METRICS.length - 1 ? (
									<span className="krona-landing-metric-divider hidden lg:block" aria-hidden />
								) : null}
							</div>
						))}
					</div>
				</motion.div>
			</div>
		</section>
	);
}
