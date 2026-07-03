'use client';

import * as React from 'react';
import { landingContainerClass } from './landingLayout';

const REVIEWS = [
	{
		name: 'Dylan R.',
		role: 'Web designer',
		text: 'I used to bounce between a timer, a task app, and my calendar. Krona keeps the essentials in one place.',
		initials: 'DR',
	},
	{
		name: 'Sofia M.',
		role: 'Brand designer',
		text: 'Client deadlines land in reminders automatically. I stopped double-checking spreadsheets every morning.',
		initials: 'SM',
	},
	{
		name: 'Mark T.',
		role: 'Freelance developer',
		text: 'The focus timer sitting next to my task list sounds simple, but it is the combo I actually use daily.',
		initials: 'MT',
	},
	{
		name: 'Alex R.',
		role: 'Product designer',
		text: 'Notes, tasks, and schedule in one view means less tab-hopping when a client message comes in.',
		initials: 'AR',
	},
	{
		name: 'Jordan L.',
		role: 'Remote developer',
		text: 'I review my weekly stats on Fridays. Nothing flashy—just enough to see if I am slipping.',
		initials: 'JL',
	},
	{
		name: 'Morgan C.',
		role: 'Indie creator',
		text: 'Project deadlines sync to reminders without me setting them twice. Small detail, big difference.',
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
	const sectionRef = React.useRef<HTMLElement>(null);
	const marqueeRef = React.useRef<HTMLDivElement>(null);
	const marqueeRow = React.useMemo(() => [...REVIEWS, ...REVIEWS], []);

	React.useEffect(() => {
		const section = sectionRef.current;
		const marquee = marqueeRef.current;
		if (!section || !marquee) return;

		const pauseWhenHidden = (visible: boolean) => {
			marquee.classList.toggle('krona-marquee--paused', !visible);
		};

		if (typeof IntersectionObserver === 'undefined') return;

		const observer = new IntersectionObserver(
			([entry]) => {
				pauseWhenHidden(entry?.isIntersecting ?? false);
			},
			{ rootMargin: '80px 0px', threshold: 0 },
		);

		observer.observe(section);
		return () => observer.disconnect();
	}, []);

	return (
		<section
			ref={sectionRef}
			id="reviews"
			className="scroll-mt-28 py-16 sm:py-20"
			style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 360px' }}
		>
			<div className={landingContainerClass}>
				<div className="mx-auto max-w-2xl text-center">
					<h2 className="text-3xl font-bold tracking-tight text-[var(--km-text)] sm:text-4xl">
						Loved by focused builders
					</h2>
					<p className="mt-3 text-[var(--km-text-muted)]">
						Freelancers, designers, developers & creators
					</p>
				</div>
			</div>

			<div className="krona-landing-reviews-marquee relative mt-10 w-full overflow-hidden">
				<div ref={marqueeRef} className="krona-marquee gap-5 px-4 sm:gap-6 sm:px-6">
					{marqueeRow.map((review, i) => (
						<ReviewCard key={`${review.name}-${i}`} {...review} />
					))}
				</div>
			</div>
		</section>
	);
}
