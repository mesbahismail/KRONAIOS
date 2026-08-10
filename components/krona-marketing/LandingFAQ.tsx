'use client';

import * as React from 'react';
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion';
import { LANDING_FAQS } from '@/lib/landingFaqs';
import { landingContainerClass } from './landingLayout';

export default function LandingFAQ() {
	return (
		<section id="faq" className="scroll-mt-24 py-20">
			<div className={landingContainerClass}>
				<div className="mx-auto max-w-2xl">
				<h2 className="text-center text-3xl font-bold text-[var(--km-text)] sm:text-4xl">
					Ask, and you shall know.
				</h2>
				<p className="mt-3 text-center krona-landing-body">
					A few common questions and answers.
				</p>
				<Accordion type="single" collapsible className="mt-10 w-full space-y-2">
					{LANDING_FAQS.map((item, i) => (
						<AccordionItem
							key={item.q}
							value={`item-${i}`}
							className="rounded-[var(--km-radius-lg)] border border-[var(--km-border)] bg-[var(--km-surface)] px-4 transition hover:border-[var(--km-text-muted)]/30"
						>
							<AccordionTrigger className="text-left text-[var(--km-text)] hover:no-underline [&>svg]:text-[var(--km-text-muted)]">
								{item.q}
							</AccordionTrigger>
							<AccordionContent className="krona-landing-body">{item.a}</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>
				</div>
			</div>
		</section>
	);
}
