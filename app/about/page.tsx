'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Mail } from 'lucide-react';
import LandingTopChrome from '@/components/krona-marketing/LandingTopChrome';
import LandingFooter from '@/components/krona-marketing/LandingFooter';
import { landingContainerClass } from '@/components/krona-marketing/landingLayout';
import { LEGAL_SUPPORT_EMAIL } from '@/lib/legal';

export default function AboutPage() {
	return (
		<>
			<LandingTopChrome />
			<main className="krona-landing-main overflow-x-clip">
				<section className="py-16 sm:py-20">
					<div className={landingContainerClass}>
						<div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
							<div className="min-w-0">
								<p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--krona-accent)]">
									About Krona
								</p>
								<h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--km-text)] sm:text-4xl lg:text-5xl">
									Built for freelancers who want one calm workspace
								</h1>
								<p className="mt-5 text-[1.0625rem] leading-relaxed text-[var(--km-text-muted)]">
									Krona brings focus sessions, projects, tasks, notes, routines, and
									performance tracking together so you can plan work, stay in deep
									focus, and see what actually gets done — without juggling a stack
									of apps.
								</p>
								<p className="mt-4 text-[1.0625rem] leading-relaxed text-[var(--km-text-muted)]">
									Whether you&apos;re shipping client projects or building your own
									product, Krona is designed to keep your day clear and your
									momentum visible.
								</p>
								<div className="mt-8 flex flex-wrap gap-3">
									<Link
										href="/signin/signup"
										className="krona-btn-gradient inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
									>
										Create free account
										<ArrowRight size={16} aria-hidden />
									</Link>
									<a
										href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
										className="inline-flex items-center gap-2 rounded-[var(--km-radius-lg)] border border-[var(--km-border)] px-6 py-3 text-sm font-semibold text-[var(--km-text)] no-underline hover:border-[var(--km-text-muted)]/40"
									>
										<Mail size={16} aria-hidden />
										Contact us
									</a>
								</div>
							</div>
							<div className="overflow-hidden rounded-[var(--km-radius-xl)] border border-[var(--km-border)] bg-[var(--km-surface)] shadow-[0_24px_80px_rgba(0,0,0,0.28)]">
								<Image
									src="/app-screens/Dashboard.png"
									alt="Krona dashboard with focus timer, tasks, and daily progress"
									width={1280}
									height={800}
									className="h-auto w-full"
									priority
								/>
							</div>
						</div>
					</div>
				</section>
			</main>
			<LandingFooter />
		</>
	);
}
