'use client';

import { motion } from 'framer-motion';
import {
	Bell,
	CalendarDays,
	Clock,
	LineChart,
	ListTodo,
	StickyNote,
	Timer,
	Trophy,
} from 'lucide-react';
import { landingContainerClass } from './landingLayout';

const ALL_IN_ONE_ITEMS = [
	{ label: 'Tasks & Projects', Icon: ListTodo },
	{ label: 'Focus Sessions', Icon: Timer },
	{ label: 'Notes & Ideas', Icon: StickyNote },
	{ label: 'Time Tracking', Icon: Clock },
	{ label: 'Routines', Icon: CalendarDays },
	{ label: 'Productivity Insights', Icon: LineChart },
	{ label: 'Reminders', Icon: Bell },
	{ label: 'Challenges', Icon: Trophy },
] as const;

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
					style={{ background: 'var(--km-banner-gradient)' }}
				>
					<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.18),transparent_55%)]" />
					<motion.div
						className="relative"
						initial={{ opacity: 0, y: 12 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						transition={{ duration: 0.45 }}
					>
						<h2 className="whitespace-nowrap text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-4xl">
							Everything You Need. All in One Place.
						</h2>
					</motion.div>

					<ul className="krona-landing-all-in-one-grid relative w-full text-white">
						{ALL_IN_ONE_ITEMS.map(({ label, Icon }) => (
							<li key={label} className="krona-landing-all-in-one-item">
								<span
									className="krona-landing-all-in-one-icon"
									aria-hidden
								>
									<Icon size={20} strokeWidth={2.25} />
								</span>
								<span className="min-w-0 text-sm font-semibold leading-snug sm:text-base">
									{label}
								</span>
							</li>
						))}
					</ul>
				</motion.div>
			</div>
		</section>
	);
}
