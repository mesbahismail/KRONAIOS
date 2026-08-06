'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { landingContainerClass } from './landingLayout';

export function LandingCTA() {
	return (
		<section className="py-16">
			<div className={landingContainerClass}>
			<motion.div
				className="krona-landing-cta-surface relative w-full overflow-hidden rounded-[var(--km-radius-xl)] px-6 py-16 text-center sm:px-12 sm:py-20"
				initial={{ opacity: 0, scale: 0.98 }}
				whileInView={{ opacity: 1, scale: 1 }}
				viewport={{ once: true }}
				transition={{ duration: 0.5 }}
				style={{ background: 'var(--km-banner-gradient)' }}
			>
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.2),transparent_50%)]" />
				<h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
					Ready to enter your zone?
				</h2>
				<p className="relative mx-auto mt-4 max-w-xl text-[1.0625rem] font-normal leading-[1.625] text-white/[0.72]">
					Bring your focus, projects, schedule, and growth into one clean workspace.
					Create an account and use Krona free—upgrade only when you need Pro.
				</p>
				<Link
					href="/signin/signup"
					className="krona-btn-gradient krona-landing-cta-full relative mt-8 inline-flex items-center justify-center gap-2 px-10 py-4 text-base"
				>
					Create free account
					<ArrowRight size={18} aria-hidden />
				</Link>
			</motion.div>
			</div>
		</section>
	);
}
