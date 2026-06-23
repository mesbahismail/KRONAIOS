'use client';

import { Check, Circle } from 'lucide-react';
import { Box, Typography } from '@mui/joy';
import { cn } from '@/lib/utils';
import { getPasswordRuleResults } from '@/lib/passwordPolicy';

type PasswordGuidelinesProps = {
	password: string;
	className?: string;
	/** `auth` = sign-in/sign-up forms; `joy` = MUI Joy settings pages */
	variant?: 'auth' | 'joy';
};

export default function PasswordGuidelines({
	password,
	className,
	variant = 'auth',
}: PasswordGuidelinesProps) {
	const rules = getPasswordRuleResults(password);

	if (variant === 'joy') {
		return (
			<Box component="ul" sx={{ m: 0, mt: 1, p: 0, listStyle: 'none' }}>
				{rules.map((rule) => (
					<Box
						component="li"
						key={rule.id}
						sx={{
							display: 'flex',
							alignItems: 'flex-start',
							gap: 0.75,
							py: 0.25,
						}}
					>
						{rule.met ? (
							<Check size={14} color="#4ade80" aria-hidden style={{ marginTop: 2 }} />
						) : (
							<Circle
								size={14}
								color="var(--krona-text-muted)"
								aria-hidden
								style={{ marginTop: 2, opacity: 0.5 }}
							/>
						)}
						<Typography
							level="body-xs"
							sx={{
								color: rule.met ? '#4ade80' : 'var(--krona-text-muted)',
								lineHeight: 1.45,
							}}
						>
							{rule.label}
						</Typography>
					</Box>
				))}
			</Box>
		);
	}

	return (
		<ul
			className={cn('mt-2 space-y-1.5 text-xs', className)}
			aria-live="polite"
			aria-label="Password requirements"
		>
			{rules.map((rule) => (
				<li
					key={rule.id}
					className={cn(
						'flex items-start gap-1.5',
						rule.met ? 'text-emerald-400' : 'text-[var(--krona-text-muted)]',
					)}
				>
					{rule.met ? (
						<Check size={14} className="mt-0.5 shrink-0" aria-hidden />
					) : (
						<Circle size={14} className="mt-0.5 shrink-0 opacity-50" aria-hidden />
					)}
					<span>{rule.label}</span>
				</li>
			))}
		</ul>
	);
}
