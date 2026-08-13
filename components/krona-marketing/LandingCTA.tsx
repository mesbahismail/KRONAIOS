'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { landingContainerClass } from './landingLayout';

export function LandingCTA() {
	return (
		<section className="py-16">
			<div className={landingContainerClass}>
			<div
				className="krona-landing-cta-surface relative w-full overflow-hidden rounded-[var(--km-radius-xl)] px-6 py-16 text-center sm:px-12 sm:py-20"
				style={{ background: 'var(--km-banner-gradient)' }}
			>
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.14),transparent_50%)]" />
				<h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
					Ready to Take Control of Your Time?
				</h2>
				<p className="relative mx-auto mt-4 max-w-xl text-[1.0625rem] font-normal leading-[1.625] text-white/[0.64]">
					Start for free and bring your work into one place. Upgrade to Pro whenever
					you&apos;re ready for more.
				</p>
				<Link
					href="/signin/signup"
					className="krona-btn-gradient krona-landing-cta-full relative mt-8 inline-flex items-center justify-center gap-2 px-10 py-4 text-base"
				>
					Create free account
					<ArrowRight size={18} aria-hidden />
				</Link>
			</div>
			</div>
		</section>
	);
}
