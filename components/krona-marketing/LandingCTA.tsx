'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';

export function LandingCTA() {
	return (
		<section className="px-4 py-16 sm:px-6 lg:px-8">
			<motion.div
				className="relative mx-auto max-w-5xl overflow-hidden rounded-[var(--km-radius-xl)] px-6 py-16 text-center sm:px-12 sm:py-20"
				initial={{ opacity: 0, scale: 0.98 }}
				whileInView={{ opacity: 1, scale: 1 }}
				viewport={{ once: true }}
				transition={{ duration: 0.5 }}
				style={{
					background: 'var(--km-gradient)',
					boxShadow: '0 32px 80px rgba(99, 32, 222, 0.35)',
				}}
			>
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.2),transparent_50%)]" />
				<h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
					Ready to enter your zone?
				</h2>
				<p className="relative mx-auto mt-4 max-w-xl text-base text-white/90 sm:text-lg">
					Bring your focus, projects, schedule, invoices, and growth into one clean workspace.
				</p>
				<Link
					href="/signin/signup"
					className="relative mt-8 inline-flex rounded-full bg-white px-10 py-4 text-base font-bold text-[#171b28] shadow-xl transition hover:bg-white/95 hover:shadow-2xl"
				>
					Get Started
				</Link>
			</motion.div>
		</section>
	);
}
