'use client';

import * as React from 'react';
import Link from 'next/link';
import LandingTopChrome from './LandingTopChrome';
import LandingFooter from './LandingFooter';
import { landingContainerClass } from './landingLayout';
import {
	LEGAL_COMPANY_NAME,
	LEGAL_EFFECTIVE_DATE,
	LEGAL_SUPPORT_EMAIL,
} from '@/lib/legal';

export type LegalSection = {
	title: string;
	body: React.ReactNode;
};

type LegalDocumentPageProps = {
	title: string;
	subtitle: string;
	sections: LegalSection[];
};

const legalLinkClass =
	'text-[var(--km-text)] underline underline-offset-2 opacity-90 hover:opacity-100';

export default function LegalDocumentPage({
	title,
	subtitle,
	sections,
}: LegalDocumentPageProps) {
	return (
		<>
			<LandingTopChrome />
			<main className="min-h-[60vh] py-12 sm:py-16">
				<div className={`${landingContainerClass} mx-auto max-w-3xl`}>
					<p className="text-sm text-[var(--km-text-muted)]">
						Last updated: {LEGAL_EFFECTIVE_DATE}
					</p>
					<h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--km-text)] sm:text-4xl">
						{title}
					</h1>
					<p className="mt-3 text-base leading-relaxed text-[var(--km-text-muted)]">
						{subtitle}
					</p>

					<nav
						aria-label="Related policies"
						className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm"
					>
						<Link href="/terms" className={legalLinkClass}>
							Terms of Service
						</Link>
						<Link href="/privacy" className={legalLinkClass}>
							Privacy Policy
						</Link>
						<Link href="/refund" className={legalLinkClass}>
							Refund Policy
						</Link>
					</nav>

					<div className="mt-10 space-y-10">
						{sections.map((section) => (
							<section key={section.title}>
								<h2 className="text-xl font-semibold text-[var(--km-text)]">
									{section.title}
								</h2>
								<div className="mt-3 space-y-3 text-base leading-relaxed text-[var(--km-text-muted)] [&_a]:text-[var(--km-text)] [&_a]:underline [&_a]:underline-offset-2 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
									{section.body}
								</div>
							</section>
						))}
					</div>

					<p className="mt-12 text-sm text-[var(--km-text-muted)]">
						Questions? Contact{' '}
						<a href={`mailto:${LEGAL_SUPPORT_EMAIL}`} className={legalLinkClass}>
							{LEGAL_SUPPORT_EMAIL}
						</a>{' '}
						or visit our{' '}
						<Link href="/contact" className={legalLinkClass}>
							contact page
						</Link>
						. {LEGAL_COMPANY_NAME} operates Krona at{' '}
						<a href="https://www.getkrona.app" className={legalLinkClass}>
							getkrona.app
						</a>
						.
					</p>
				</div>
			</main>
			<LandingFooter />
		</>
	);
}
