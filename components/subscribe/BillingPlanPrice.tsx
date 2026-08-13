import {
	BILLING_PLANS,
	type BillingInterval,
} from '@/lib/billingPlans';

type BillingPlanPriceProps = {
	interval: BillingInterval;
	size?: 'sm' | 'lg';
	className?: string;
};

export default function BillingPlanPrice({
	interval,
	size = 'lg',
	className = '',
}: BillingPlanPriceProps) {
	const headlineClass =
		size === 'lg'
			? 'text-2xl font-semibold tracking-tight text-[var(--km-text,var(--krona-text))]'
			: 'text-sm font-bold tracking-tight text-[var(--krona-text)]';
	const hintClass =
		size === 'lg'
			? 'text-sm text-[var(--km-text-muted,var(--krona-text-muted))]'
			: 'text-xs text-[var(--krona-text-muted)]';

	if (interval === 'yearly') {
		const yearly = BILLING_PLANS.yearly;
		return (
			<div className={className}>
				<p className={headlineClass}>{yearly.perMonthLine}</p>
				<p className={`mt-1 ${hintClass}`}>
					<span className="mr-1.5 line-through opacity-70">
						{BILLING_PLANS.monthly.priceLabel}/month
					</span>
					{yearly.compareLine}
				</p>
				<p className={`mt-0.5 ${hintClass}`}>{yearly.billedLine}</p>
			</div>
		);
	}

	return (
		<p className={`${headlineClass} ${className}`.trim()}>
			{BILLING_PLANS.monthly.priceLine}
		</p>
	);
}
