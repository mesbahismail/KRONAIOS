'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { landingContainerClass } from './landingLayout';
import { FeatureVisual } from './mockups';

const FEATURES = [
	{
		title: 'Focus Timer',
		body: 'Set work and break lengths, then start a session while you work.\nAttach it to a task so the time shows up on that project—not just as a random number on a clock.',
	},
	{
		title: 'Tasks & Projects',
		body: 'Client jobs and personal to-dos live in the same place.\nPrioritize, check things off, and see what’s due next without opening another app.',
	},
	{
		title: 'Healthy Schedule',
		body: 'Build a routine that fits how you actually work—not some perfect day you’ll abandon by Wednesday.\nBlock focus time and keep habits you can stick with.',
	},
	{
		title: 'Krona AI',
		body: 'Ask for help planning the day, drafting a note, or creating tasks—right inside Krona.\nYou’re still in charge of what gets saved.',
	},
	{
		title: 'Daily Challenges',
		body: 'Pick something for today, set a reward if you want, and track progress as you go.\nHandy when you need a little push to finish what you started.',
	},
	{
		title: 'Performance Tracking',
		body: 'Look back at where your time went by week or month.\nSpot patterns, adjust your week, and skip the spreadsheet.',
	},
];

export default function LandingFeatures() {
	return (
		<section id="features" className="scroll-mt-24 py-20">
			<div className={landingContainerClass}>
				<div className="mx-auto max-w-2xl text-center">
					<h2 className="text-3xl font-bold leading-[1.5] tracking-tight text-[var(--km-text)] sm:text-4xl">
						Krona helps you work smarter and make every minute count.
					</h2>
				</div>

				<div className="mt-20 space-y-24 lg:space-y-32">
					{FEATURES.map((f, i) => {
						const reverse = i % 2 === 1;
						return (
							<div
								key={f.title}
								className={`krona-landing-feature ${reverse ? 'krona-landing-feature--reverse' : ''}`}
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
											className="krona-btn-gradient krona-landing-feature-cta mt-8 hidden items-center justify-center gap-2 px-7 py-3 text-sm lg:inline-flex"
										>
											Try it free
											<ArrowRight size={16} aria-hidden />
										</Link>
									</div>
								</div>
								<div className="krona-landing-feature-visual min-w-0">
									<FeatureVisual variant={i} />
								</div>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
