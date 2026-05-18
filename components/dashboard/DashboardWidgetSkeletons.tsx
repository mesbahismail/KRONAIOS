'use client';

import { Box, Skeleton } from '@mui/joy';
import { kronaSkeletonSx, kronaWidgetListItemSx } from '@/lib/kronaStyles';
const NOTE_CARD_WIDTH = 'calc((100% - 36px) / 3.25)';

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

export function TaskListSkeleton({ count = 4 }: { count?: number }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }} aria-busy aria-label="Loading tasks">
			{Array.from({ length: count }, (_, i) => (
				<Box
					key={i}
					sx={{
						...kronaWidgetListItemSx,
						p: 1.25,
						display: 'flex',
						alignItems: 'center',
						gap: 1.5,
						pointerEvents: 'none',
					}}
				>
					<Skeleton
						variant="circular"
						animation="wave"
						sx={{ ...kronaSkeletonSx, width: 20, height: 20, flexShrink: 0 }}
					/>
					<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
						<LineSkeleton width={i % 2 === 0 ? '72%' : '58%'} height={14} />
						<LineSkeleton width={i % 2 === 0 ? '48%' : '64%'} height={10} />
					</Box>
				</Box>
			))}
		</Box>
	);
}

export function NotesCarouselSkeleton({ count = 4 }: { count?: number }) {
	return (
		<Box
			aria-busy="true"
			aria-label="Loading notes"
			sx={{
				display: 'flex',
				flexDirection: 'row',
				gap: 1.5,
				minHeight: 72,
				overflowX: 'hidden',
				pb: 0.25,
			}}
		>
			{Array.from({ length: count }, (_, i) => (
				<Box
					key={i}
					sx={{
						flex: '0 0 auto',
						width: NOTE_CARD_WIDTH,
						minWidth: 112,
						maxWidth: 200,
					}}
				>
					<Box
						sx={{
							...kronaWidgetListItemSx,
							minHeight: 72,
							height: '100%',
							p: 1.25,
							display: 'flex',
							flexDirection: 'column',
							gap: 0.75,
							boxSizing: 'border-box',
							pointerEvents: 'none',
						}}
					>
						<LineSkeleton width={i % 2 === 0 ? '80%' : '65%'} height={14} />
						<LineSkeleton width="90%" height={10} />
					</Box>
				</Box>
			))}
		</Box>
	);
}

export function ReminderListSkeleton({ count = 3 }: { count?: number }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }} aria-busy aria-label="Loading reminders">
			{Array.from({ length: count }, (_, i) => (
				<Box
					key={i}
					sx={{
						...kronaWidgetListItemSx,
						p: 1.25,
						display: 'flex',
						alignItems: 'flex-start',
						justifyContent: 'space-between',
						gap: 1,
						pointerEvents: 'none',
					}}
				>
					<Box sx={{ display: 'flex', gap: 0.75, flex: 1, minWidth: 0 }}>
						<Skeleton
							variant="rectangular"
							animation="wave"
							sx={{ ...kronaSkeletonSx, width: 16, height: 16, borderRadius: 4, flexShrink: 0 }}
						/>
						<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
							<LineSkeleton width={i % 2 === 0 ? '70%' : '55%'} height={14} />
							<LineSkeleton width="40%" height={10} />
						</Box>
					</Box>
					<Skeleton
						variant="rectangular"
						animation="wave"
						sx={{ ...kronaSkeletonSx, width: 52, height: 22, borderRadius: '999px', flexShrink: 0 }}
					/>
				</Box>
			))}
		</Box>
	);
}

export function RoutineListSkeleton({ count = 6 }: { count?: number }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }} aria-busy aria-label="Loading routine">
			{Array.from({ length: count }, (_, i) => (
				<Box
					key={i}
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1,
						minHeight: 28,
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1, minWidth: 0 }}>
						<Skeleton
							variant="circular"
							animation="wave"
							sx={{ ...kronaSkeletonSx, width: 18, height: 18, flexShrink: 0 }}
						/>
						<LineSkeleton width={i % 2 === 0 ? '62%' : '48%'} height={12} />
					</Box>
					<LineSkeleton width={36} height={10} />
				</Box>
			))}
		</Box>
	);
}
