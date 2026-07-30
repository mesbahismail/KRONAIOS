'use client';

import Link from 'next/link';
import { ArrowRight, Mail } from 'lucide-react';
import LandingTopChrome from '@/components/krona-marketing/LandingTopChrome';
import LandingFooter from '@/components/krona-marketing/LandingFooter';
import { landingContainerClass } from '@/components/krona-marketing/landingLayout';
import { LEGAL_SUPPORT_EMAIL, LEGAL_WEBSITE_URL } from '@/lib/legal';

export default function ContactPage() {
	return (
		<>
			<LandingTopChrome />
			<main className="krona-landing-main overflow-x-clip">
				<section className="py-16 sm:py-20">
					<div className={`${landingContainerClass} mx-auto max-w-2xl text-center`}>
						<p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--krona-accent)]">
							Contact
						</p>
						<h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--km-text)] sm:text-4xl lg:text-5xl">
							We&apos;re here to help
						</h1>
						<p className="mt-5 text-[1.0625rem] leading-relaxed text-[var(--km-text-muted)]">
							Questions about Krona, billing, or your workspace? Reach the team
							directly and we&apos;ll get back to you as soon as we can.
						</p>

						<div className="mt-10 rounded-[var(--km-radius-xl)] border border-[var(--km-border)] bg-[var(--km-surface)] px-6 py-8 text-left sm:px-8">
							<p className="text-sm font-semibold text-[var(--km-text)]">Email support</p>
							<a
								href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
								className="mt-2 inline-flex items-center gap-2 text-lg font-semibold text-[var(--krona-accent)] no-underline hover:underline"
							>
								<Mail size={18} aria-hidden />
								{LEGAL_SUPPORT_EMAIL}
							</a>
							<p className="mt-4 text-sm leading-relaxed text-[var(--km-text-muted)]">
								For billing or refund questions, include the email on your Krona
								account so we can find your subscription faster.
							</p>
						</div>

						<div className="mt-8 flex flex-wrap items-center justify-center gap-3">
							<a
								href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
								className="krona-btn-gradient inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold no-underline"
							>
								Email Krona
								<ArrowRight size={16} aria-hidden />
							</a>
							<Link
								href="/"
								className="inline-flex items-center gap-2 rounded-[var(--km-radius-lg)] border border-[var(--km-border)] px-6 py-3 text-sm font-semibold text-[var(--km-text)] no-underline hover:border-[var(--km-text-muted)]/40"
							>
								Back to {LEGAL_WEBSITE_URL.replace('https://', '')}
							</Link>
						</div>
					</div>
				</section>
			</main>
			<LandingFooter />
		</>
	);
}
