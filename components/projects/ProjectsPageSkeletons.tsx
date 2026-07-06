'use client';

import { Box, Skeleton } from '@mui/joy';
import { kronaSkeletonSx, kronaToolbarRowSx } from '@/lib/kronaStyles';
import { TaskListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';

function LineSkeleton({
	width,
	height = 12,
	sx,
}: {
	width: string | number;
	height?: number;
	sx?: object;
}) {
	return (
		<Skeleton
			variant="rectangular"
			animation="wave"
			sx={{
				...kronaSkeletonSx,
				width,
				height,
				borderRadius: 6,
				...sx,
			}}
		/>
	);
}

export function ProjectsListSkeleton({ count = 5 }: { count?: number }) {
	return (
		<Box aria-busy aria-label="Loading projects">
			<Box
				sx={{
					...kronaToolbarRowSx,
					mb: 2,
					pointerEvents: 'none',
				}}
			>
				<LineSkeleton width="100%" height={40} sx={{ borderRadius: 12, flex: 1 }} />
				<Skeleton
					variant="rectangular"
					animation="wave"
					sx={{ ...kronaSkeletonSx, width: 40, height: 40, borderRadius: 12, flexShrink: 0 }}
				/>
			</Box>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
				{Array.from({ length: count }, (_, i) => (
					<Box
						key={i}
						sx={{
							display: 'flex',
							flexDirection: 'column',
							gap: 0.75,
							px: 1,
							py: 1.25,
							pointerEvents: 'none',
						}}
					>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
							<Skeleton
								variant="rectangular"
								animation="wave"
								sx={{
									...kronaSkeletonSx,
									width: 20,
									height: 20,
									borderRadius: 4,
									flexShrink: 0,
								}}
							/>
							<LineSkeleton width={i % 2 === 0 ? '58%' : '72%'} height={16} />
						</Box>
						<Box sx={{ ml: 3.5 }}>
							<LineSkeleton width={i % 2 === 0 ? '36%' : '44%'} height={12} />
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	);
}

export function ProjectsDetailSkeleton() {
	return (
		<Box aria-busy aria-label="Loading project details">
			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					gap: 1.5,
					px: 1.5,
					mb: 2,
					pointerEvents: 'none',
				}}
			>
				<LineSkeleton width="42%" height={28} sx={{ borderRadius: 8 }} />
				<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
					<LineSkeleton width={96} height={14} />
					<LineSkeleton width={120} height={14} />
					<LineSkeleton width={88} height={14} />
				</Box>
			</Box>
			<Box sx={{ px: 1.5, mb: 2, pointerEvents: 'none' }}>
				<LineSkeleton width="100%" height={40} sx={{ borderRadius: 12 }} />
			</Box>
			<Box sx={{ px: 0.5 }}>
				<TaskListSkeleton count={5} />
			</Box>
		</Box>
	);
}
