'use client';

import * as React from 'react';
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion';
import { landingContainerClass } from './landingLayout';

const FAQS = [
	{
		q: 'What is Krona?',
		a: 'Krona is an all-in-one productivity workspace—tasks, projects, focus sessions, notes, deadlines, time tracking, invoices, and performance insights in one place.',
	},
	{
		q: 'Who is Krona for?',
		a: 'Freelancers, remote workers, designers, developers, solopreneurs, and indie creators who want clarity without juggling a dozen tools.',
	},
	{
		q: 'Can I track invoices and earnings?',
		a: 'Yes. Create and track invoices, see what is paid or outstanding, and keep deadlines and earnings visible alongside the rest of your workflow.',
	},
	{
		q: 'Does Krona include a focus timer?',
		a: 'Yes — deep work cycles, breaks, and momentum-friendly sessions are built in so you can stay in the zone.',
	},
	{
		q: 'Is there an AI coach?',
		a: 'Krona includes an AI productivity coach to help you plan, reflect, and get actionable guidance tailored to how you work.',
	},
	{
		q: 'Can I use Krona for client work?',
		a: 'Absolutely. Organize client projects, time, invoices, and performance in one place built for professional workflows.',
	},
	{
		q: 'How do trials, billing, and refunds work?',
		a: 'Krona includes a 7-day free trial with full workspace access. Billing is handled by Lemon Squeezy; you can cancel anytime before the trial ends to avoid charges. See our Refund Policy for details on paid subscriptions.',
	},
];

export default function LandingFAQ() {
	return (
		<section id="faq" className="scroll-mt-24 py-20">
			<div className={landingContainerClass}>
				<div className="mx-auto max-w-2xl">
				<h2 className="text-center text-3xl font-bold text-[var(--km-text)] sm:text-4xl">FAQs</h2>
				<p className="mt-3 text-center text-[var(--km-text-muted)]">Everything you need to know</p>
				<Accordion type="single" collapsible className="mt-10 w-full space-y-2">
					{FAQS.map((item, i) => (
						<AccordionItem
							key={item.q}
							value={`item-${i}`}
							className="rounded-[var(--km-radius-lg)] border border-[var(--km-border)] bg-[var(--km-surface)] px-4 transition hover:border-[var(--km-text-muted)]/30"
						>
							<AccordionTrigger className="text-left text-[var(--km-text)] hover:no-underline [&>svg]:text-[var(--km-text-muted)]">
								{item.q}
							</AccordionTrigger>
							<AccordionContent className="text-[var(--km-text-muted)]">{item.a}</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>
				</div>
			</div>
		</section>
	);
}
