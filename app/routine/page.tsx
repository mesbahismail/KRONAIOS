'use client';

import dynamic from 'next/dynamic';
import { Box, Typography } from '@mui/joy';
import Background from '@/components/Background';

const RoutineViewPage = dynamic(() => import('@/components/routine/RoutineViewPage'), {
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
			<Typography level="body-md">Loading routine…</Typography>
		</Box>
	),
});

export default function RoutineRoute() {
	return <RoutineViewPage />;
}
