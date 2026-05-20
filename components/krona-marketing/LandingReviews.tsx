'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { landingContainerClass } from './landingLayout';

const REVIEWS = [
	{
		name: 'Dylan R.',
		role: 'Web Designer',
		text: 'I replaced 4 different tools with Krona. It saves me at least 6 hours every week.',
		initials: 'DR',
	},
	{
		name: 'Sofia M.',
		role: 'Brand Designer',
		text: 'Invoices, tasks, clients—everything organized and super easy to use.',
		initials: 'SM',
	},
	{
		name: 'Mark T.',
		role: 'Freelance Developer',
		text: 'The focus timer and dashboard keep me productive all day.',
		initials: 'MT',
	},
	{
		name: 'Alex Rivera',
		role: 'Freelance designer',
		text: 'Finally one place for focus, invoices, and my week. Feels calm instead of chaotic.',
		initials: 'AR',
	},
	{
		name: 'Jordan Lee',
		role: 'Remote developer',
		text: 'The timer + task combo clicked for me. I ship more without burning out.',
		initials: 'JL',
	},
	{
		name: 'Morgan Chen',
		role: 'Solopreneur',
		text: 'Invoices and earnings in one glance. No spreadsheet gymnastics.',
		initials: 'MC',
	},
];

function ReviewCard({
	name,
	role,
	text,
	initials,
}: {
	name: string;
	role: string;
	text: string;
	initials: string;
}) {
	return (
		<article className="krona-landing-review-card krona-landing-review-card--marquee w-[300px] shrink-0 sm:w-[340px]">
			<div
				className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
				style={{ background: 'var(--km-gradient)' }}
				aria-hidden
			>
				{initials}
			</div>
			<p className="mt-4 flex-1 text-base font-semibold leading-snug text-[var(--km-text)]">
				&ldquo;{text}&rdquo;
			</p>
			<div className="mt-4 shrink-0">
				<p className="text-sm font-semibold text-[var(--km-text)]">{name}</p>
				<p className="text-sm text-[var(--km-text-muted)]">{role}</p>
			</div>
		</article>
	);
}

export default function LandingReviews() {
	const marqueeRow = React.useMemo(() => [...REVIEWS, ...REVIEWS], []);

	return (
		<section id="reviews" className="scroll-mt-28 py-16 sm:py-20">
			<div className={landingContainerClass}>
				<motion.div
					className="mx-auto max-w-2xl text-center"
					initial={{ opacity: 0, y: 16 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
				>
					<h2 className="text-3xl font-bold tracking-tight text-[var(--km-text)] sm:text-4xl">
						Loved by focused builders
					</h2>
					<p className="mt-3 text-[var(--km-text-muted)]">
						Freelancers, designers, developers & creators
					</p>
				</motion.div>
			</div>

			<div className="krona-landing-reviews-marquee relative mt-10 w-full overflow-hidden">
				<div
					className="pointer-events-none absolute left-0 top-0 z-10 h-full w-12 sm:w-20"
					style={{
						background: 'linear-gradient(to right, var(--km-bg), transparent)',
					}}
					aria-hidden
				/>
				<div
					className="pointer-events-none absolute right-0 top-0 z-10 h-full w-12 sm:w-20"
					style={{
						background: 'linear-gradient(to left, var(--km-bg), transparent)',
					}}
					aria-hidden
				/>
				<div className="krona-marquee gap-5 px-4 sm:gap-6 sm:px-6">
					{marqueeRow.map((review, i) => (
						<ReviewCard key={`${review.name}-${i}`} {...review} />
					))}
				</div>
			</div>
		</section>
	);
}
