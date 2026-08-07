'use client';

import {
	BILLING_PLANS,
	type BillingInterval,
} from '@/lib/billingPlans';

type BillingIntervalToggleProps = {
	value: BillingInterval;
	onChange: (interval: BillingInterval) => void;
	/** Use Joy-friendly classes when embedded in settings. */
	className?: string;
};

export default function BillingIntervalToggle({
	value,
	onChange,
	className = '',
}: BillingIntervalToggleProps) {
	return (
		<div
			className={`relative grid grid-cols-2 gap-1 rounded-full border border-[var(--km-border,var(--krona-surface-border))] bg-[var(--km-glass-fill,var(--krona-widget-bg))] p-1 ${className}`}
			role="group"
			aria-label="Billing interval"
		>
			{(['monthly', 'yearly'] as const).map((interval) => {
				const selected = value === interval;
				const plan = BILLING_PLANS[interval];
				return (
					<button
						key={interval}
						type="button"
						aria-pressed={selected}
						onClick={() => onChange(interval)}
						className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
							selected
								? 'bg-[var(--krona-accent)] text-white shadow-sm'
								: 'text-[var(--km-text-muted,var(--krona-text-muted))] hover:text-[var(--km-text,var(--krona-text))]'
						}`}
					>
						{plan.label}
					</button>
				);
			})}
		</div>
	);
}
