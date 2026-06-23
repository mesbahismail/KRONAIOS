'use client';

import dynamic from 'next/dynamic';
import { Box, Typography } from '@mui/joy';
import Background from '@/components/Background';

const ProjectsPageClient = dynamic(
	() => import('@/components/projects/ProjectsPageClient'),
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
				<Typography level="body-md">Loading projects…</Typography>
			</Box>
		),
	},
);

export default function ProjectsRoute() {
	return <ProjectsPageClient />;
}
