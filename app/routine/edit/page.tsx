'use client';

import dynamic from 'next/dynamic';
import { Box, Typography } from '@mui/joy';
import Background from '@/components/Background';

const RoutineEditorPage = dynamic(
	() => import('@/components/routine/RoutineEditorPage'),
	{
		loading: () => (
			<Box
				sx={{
					minHeight: '100vh',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					color: '#fff',
				}}
			>
				<Background />
				<Typography level="body-md">Loading editor…</Typography>
			</Box>
		),
	},
);

export default function RoutineEditRoute() {
	return <RoutineEditorPage />;
}
