'use client';

import { Box, Typography } from '@mui/joy';
import { Palmtree } from 'lucide-react';
import { useVacationMode } from '@/components/VacationModeContext';
import { VACATION_MODE_EMPTY_MESSAGE } from '@/lib/vacationMode';

export default function VacationModeBanner() {
	const { active } = useVacationMode();
	if (!active) return null;

	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.25,
				px: 2,
				py: 1.25,
				mb: 2,
				borderRadius: '16px',
				border: '1px solid rgba(251, 191, 36, 0.35)',
				bgcolor: 'rgba(251, 191, 36, 0.1)',
				color: 'var(--krona-text)',
				flexShrink: 0,
			}}
		>
			<Palmtree size={18} color="#fbbf24" aria-hidden />
			<Box sx={{ minWidth: 0 }}>
				<Typography level="title-sm" sx={{ fontWeight: 600, color: 'inherit' }}>
					Vacation mode is on
				</Typography>
				<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mt: 0.25 }}>
					{VACATION_MODE_EMPTY_MESSAGE} Turn it off in your account menu when you&apos;re
					back.
				</Typography>
			</Box>
		</Box>
	);
}
