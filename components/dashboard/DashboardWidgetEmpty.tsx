'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/joy';
import type { LucideIcon } from 'lucide-react';

export default function DashboardWidgetEmpty({
	icon: Icon,
	children,
}: {
	icon: LucideIcon;
	children: React.ReactNode;
}) {
	return (
		<Box
			sx={{
				flex: 1,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				textAlign: 'center',
				gap: 1.5,
				py: 1,
				minHeight: 0,
			}}
		>
			<Icon
				size={40}
				strokeWidth={1.25}
				color="var(--krona-text)"
				style={{ opacity: 0.48 }}
				aria-hidden
			/>
			<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', maxWidth: 240 }}>
				{children}
			</Typography>
		</Box>
	);
}
