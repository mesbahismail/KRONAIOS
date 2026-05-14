'use client';

import * as React from 'react';

const REVIEWS = [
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
		name: 'Sam Okonkwo',
		role: 'Indie creator',
		text: 'Premium UX. I actually want to open Krona every morning.',
		initials: 'SO',
	},
	{
		name: 'Morgan Chen',
		role: 'Solopreneur',
		text: 'Invoices and earnings in one glance. No spreadsheet gymnastics.',
		initials: 'MC',
	},
	{
		name: 'Riley Park',
		role: 'Creative director',
		text: 'Beautiful rhythm for deep work. My team asks what tool I use.',
		initials: 'RP',
	},
	{
		name: 'Casey Bloom',
		role: 'Freelance writer',
		text: 'Sticky notes + schedule keeps my pitches and drafts organized.',
		initials: 'CB',
	},
];

function StarRow() {
	return (
		<div className="mb-3 flex gap-0.5 text-[var(--km-star)]">
			{Array.from({ length: 5 }).map((_, i) => (
				<svg key={i} className="h-4 w-4 fill-current" viewBox="0 0 20 20">
					<path d="M10 1.5l2.47 5.01L18 7.36l-4 3.9.94 5.49L10 14.77 5.06 16.75 6 11.26 2 7.36l5.53-.85L10 1.5z" />
				</svg>
			))}
		</div>
	);
}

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
		<div
			className="w-[300px] shrink-0 rounded-[var(--km-radius-lg)] border border-[var(--km-border)] p-5 shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:w-[320px]"
			style={{ background: '#282e41' }}
		>
			<StarRow />
			<p className="text-sm leading-relaxed text-white/90">&ldquo;{text}&rdquo;</p>
			<div className="mt-4 flex items-center gap-3">
				<div
					className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white"
					style={{ background: 'var(--km-gradient)' }}
				>
					{initials}
				</div>
				<div>
					<p className="font-semibold text-white">{name}</p>
					<p className="text-xs text-white/55">{role}</p>
				</div>
			</div>
		</div>
	);
}

export default function LandingReviews() {
	const row = [...REVIEWS, ...REVIEWS];
	return (
		<section id="reviews" className="scroll-mt-24 py-20">
			<div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
				<h2 className="text-3xl font-bold text-[var(--km-text)] sm:text-4xl">Loved by focused builders</h2>
				<p className="mt-3 text-[var(--km-text-muted)]">Freelancers, designers, developers & creators</p>
			</div>
			<div className="relative mt-12 w-full overflow-hidden">
				<div
					className="pointer-events-none absolute left-0 top-0 z-10 h-full w-16 sm:w-24"
					style={{
						background: 'linear-gradient(to right, var(--km-bg), transparent)',
					}}
				/>
				<div
					className="pointer-events-none absolute right-0 top-0 z-10 h-full w-16 sm:w-24"
					style={{
						background: 'linear-gradient(to left, var(--km-bg), transparent)',
					}}
				/>
				<div className="krona-marquee gap-5 pl-4">
					{row.map((r, i) => (
						<ReviewCard key={`${r.name}-${i}`} {...r} />
					))}
				</div>
			</div>
		</section>
	);
}
