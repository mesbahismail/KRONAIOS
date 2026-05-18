'use client';

import { Box, Typography } from '@mui/joy';

/** Labeled horizontal rule (dashboard tasks “Done”, projects pending/done sections). */
export default function KronaListDivider({ label }: { label: string }) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				py: 0.75,
				flexShrink: 0,
			}}
		>
			<Box
				sx={{
					flex: 1,
					height: '1px',
					bgcolor: 'color-mix(in srgb, var(--krona-text) 18%, transparent)',
				}}
			/>
			<Typography
				level="body-xs"
				sx={{
					color: 'var(--krona-text-muted)',
					fontWeight: 600,
					flexShrink: 0,
					textTransform: 'uppercase',
					letterSpacing: '0.06em',
				}}
			>
				{label}
			</Typography>
			<Box
				sx={{
					flex: 1,
					height: '1px',
					bgcolor: 'color-mix(in srgb, var(--krona-text) 18%, transparent)',
				}}
			/>
		</Box>
	);
}
