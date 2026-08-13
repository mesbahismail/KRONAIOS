'use client';

import { Palmtree } from 'lucide-react';
import { useVacationMode } from '@/components/VacationModeContext';
import { VACATION_MODE_EMPTY_MESSAGE } from '@/lib/vacationMode';

/**
 * Full-width vacation notice — used on dashboard, reminders, performance, challenges.
 * Theme tokens so light seasons stay readable (no pale-on-pale yellow).
 */
export default function VacationModeBanner() {
	const { active, setActive } = useVacationMode();
	if (!active) return null;

	return (
		<div
			data-krona-vacation-banner
			role="status"
			aria-live="polite"
			style={{
				position: 'relative',
				zIndex: 2,
				width: '100%',
				boxSizing: 'border-box',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: 16,
				paddingLeft: 20,
				paddingRight: 20,
				paddingTop: 14,
				paddingBottom: 14,
				marginBottom: 16,
				borderRadius: 20,
				border: '1px solid var(--krona-vacation-border)',
				backgroundColor: 'var(--krona-vacation-day-bg)',
				flex: '0 0 auto',
				alignSelf: 'stretch',
				minHeight: 64,
			}}
		>
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: 14,
					minWidth: 0,
					flex: '1 1 auto',
				}}
			>
				<div
					aria-hidden
					style={{
						width: 40,
						height: 40,
						borderRadius: 16,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: 'var(--krona-vacation-label-bg)',
						border: '1px solid var(--krona-vacation-border)',
						flexShrink: 0,
					}}
				>
					<Palmtree
						size={20}
						strokeWidth={2.25}
						style={{ color: 'var(--krona-vacation-icon)' }}
					/>
				</div>
				<div style={{ minWidth: 0, flex: '1 1 auto' }}>
					<div
						style={{
							fontSize: 15,
							fontWeight: 700,
							lineHeight: 1.3,
							color: 'var(--krona-vacation-text)',
							fontFamily: 'Poppins, system-ui, sans-serif',
						}}
					>
						Vacation mode is on
					</div>
					<div
						style={{
							marginTop: 4,
							fontSize: 13,
							fontWeight: 500,
							lineHeight: 1.4,
							color: 'var(--krona-vacation-muted)',
							fontFamily: 'Poppins, system-ui, sans-serif',
						}}
					>
						{VACATION_MODE_EMPTY_MESSAGE}
					</div>
				</div>
			</div>
			<button
				type="button"
				onClick={() => void setActive(false)}
				style={{
					flexShrink: 0,
					marginLeft: 'auto',
					border: '1px solid var(--krona-vacation-border)',
					borderRadius: 9999,
					padding: '8px 18px',
					minHeight: 34,
					fontSize: 13,
					fontWeight: 600,
					lineHeight: 1,
					cursor: 'pointer',
					color: 'var(--krona-vacation-cta-text)',
					backgroundColor: 'var(--krona-vacation-cta-bg)',
					fontFamily: 'Poppins, system-ui, sans-serif',
					boxShadow: '0 4px 14px color-mix(in srgb, var(--krona-vacation-cta-bg) 28%, transparent)',
				}}
			>
				Back to work
			</button>
		</div>
	);
}
