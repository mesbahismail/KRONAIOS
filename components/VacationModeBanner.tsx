'use client';

import { Palmtree } from 'lucide-react';
import { useVacationMode } from '@/components/VacationModeContext';
import { VACATION_MODE_EMPTY_MESSAGE } from '@/lib/vacationMode';

/**
 * Full-width vacation notice — used on dashboard, reminders, performance, challenges.
 * Plain HTML + inline styles so Joy theme text colors cannot hide the content.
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
				borderRadius: 16,
				border: '1px solid rgba(251, 191, 36, 0.5)',
				backgroundColor: 'rgba(251, 191, 36, 0.14)',
				backgroundImage:
					'linear-gradient(90deg, rgba(251, 191, 36, 0.22) 0%, rgba(251, 191, 36, 0.1) 100%)',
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
						borderRadius: 12,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: 'rgba(251, 191, 36, 0.22)',
						border: '1px solid rgba(251, 191, 36, 0.45)',
						flexShrink: 0,
					}}
				>
					<Palmtree size={20} color="#fbbf24" strokeWidth={2.25} />
				</div>
				<div style={{ minWidth: 0, flex: '1 1 auto' }}>
					<div
						style={{
							fontSize: 15,
							fontWeight: 700,
							lineHeight: 1.3,
							color: '#fde68a',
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
							color: 'rgba(253, 230, 138, 0.82)',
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
					border: '1px solid rgba(251, 191, 36, 0.65)',
					borderRadius: 9999,
					padding: '8px 18px',
					minHeight: 34,
					fontSize: 13,
					fontWeight: 600,
					lineHeight: 1,
					cursor: 'pointer',
					color: '#1a102e',
					backgroundColor: '#fbbf24',
					fontFamily: 'Poppins, system-ui, sans-serif',
					boxShadow: '0 4px 14px rgba(251, 191, 36, 0.28)',
				}}
			>
				Back to work
			</button>
		</div>
	);
}
