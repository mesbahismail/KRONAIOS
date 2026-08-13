'use client';

import { Box } from '@mui/joy';
import {
	BILLING_PLANS,
	type BillingInterval,
} from '@/lib/billingPlans';
import { kronaTabBarSx, kronaTabButtonSx } from '@/lib/kronaStyles';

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
		<Box
			className={className}
			role="group"
			aria-label="Billing interval"
			sx={{ ...kronaTabBarSx, width: '100%' }}
		>
			{(['monthly', 'yearly'] as const).map((interval) => {
				const selected = value === interval;
				const plan = BILLING_PLANS[interval];
				return (
					<Box
						key={interval}
						component="button"
						type="button"
						className="krona-timer-tab"
						data-active={selected ? 'true' : 'false'}
						aria-pressed={selected}
						onClick={() => onChange(interval)}
						sx={{
							...kronaTabButtonSx(selected),
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							gap: 1,
						}}
					>
						{plan.label}
						{interval === 'yearly' ? (
							<Box
								component="span"
								sx={{
									borderRadius: '999px',
									px: 0.75,
									py: 0.25,
									fontSize: '10px',
									fontWeight: 700,
									letterSpacing: '0.04em',
									textTransform: 'uppercase',
									lineHeight: 1.2,
									...(selected
										? {
												bgcolor: 'rgba(255, 255, 255, 0.14)',
												color: '#fff',
											}
										: {
												bgcolor: 'color-mix(in srgb, var(--krona-accent) 22%, transparent)',
												color: 'var(--krona-accent)',
											}),
								}}
							>
								30% off
							</Box>
						) : null}
					</Box>
				);
			})}
		</Box>
	);
}
