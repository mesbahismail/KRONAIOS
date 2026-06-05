'use client';

import { Box, Skeleton } from '@mui/joy';
import {
	kronaSkeletonSx,
	kronaWidgetHorizontalCardSx,
	kronaWidgetListItemSx,
} from '@/lib/kronaStyles';
import KronaHorizontalScrollStrip from '@/components/krona/KronaHorizontalScrollStrip';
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

export function NotesListSkeleton({ count = 4 }: { count?: number }) {
	return (
		<KronaHorizontalScrollStrip
			sx={{ gap: 1.25, pb: 0.5, alignItems: 'stretch' }}
			aria-busy
			aria-label="Loading notes"
		>
			{Array.from({ length: count }, (_, i) => (
				<Box
					key={i}
					sx={{
						...kronaWidgetHorizontalCardSx,
						p: 1.5,
						display: 'flex',
						flexDirection: 'column',
						gap: 0.75,
						pointerEvents: 'none',
					}}
				>
					<LineSkeleton width="72%" height={14} />
					<LineSkeleton width="100%" height={10} />
					<LineSkeleton width="88%" height={10} />
				</Box>
			))}
		</KronaHorizontalScrollStrip>
	);
}

export function ReminderListSkeleton({ count = 3 }: { count?: number }) {
	return (
		<KronaHorizontalScrollStrip
			sx={{ gap: 1.25, pb: 0.5, alignItems: 'stretch' }}
			aria-busy
			aria-label="Loading reminders"
		>
			{Array.from({ length: count }, (_, i) => (
				<Box
					key={i}
					sx={{
						...kronaWidgetHorizontalCardSx,
						width: 154,
						p: 1.5,
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'space-between',
						gap: 1,
						pointerEvents: 'none',
					}}
				>
					<Box sx={{ display: 'flex', gap: 0.75, minWidth: 0 }}>
						<Skeleton
							variant="rectangular"
							animation="wave"
							sx={{ ...kronaSkeletonSx, width: 16, height: 16, borderRadius: 4, flexShrink: 0 }}
						/>
						<LineSkeleton width={i % 2 === 0 ? '80%' : '65%'} height={14} />
					</Box>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 0.75 }}>
						<LineSkeleton width="45%" height={10} />
						<Skeleton
							variant="rectangular"
							animation="wave"
							sx={{ ...kronaSkeletonSx, width: 52, height: 22, borderRadius: '999px', flexShrink: 0 }}
						/>
					</Box>
				</Box>
			))}
		</KronaHorizontalScrollStrip>
	);
}

export function RoutineCurrentSkeleton() {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }} aria-busy aria-label="Loading routine">
			<Box
				sx={{
					...kronaWidgetListItemSx,
					p: 1.5,
					display: 'flex',
					alignItems: 'center',
					gap: 1.25,
					minHeight: 72,
					boxSizing: 'border-box',
				}}
			>
				<Skeleton
					variant="circular"
					animation="wave"
					sx={{ ...kronaSkeletonSx, width: 28, height: 28, flexShrink: 0 }}
				/>
				<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
					<LineSkeleton width="55%" height={14} />
					<LineSkeleton width="40%" height={10} />
				</Box>
				<LineSkeleton width={52} height={22} />
			</Box>
			<Box
				sx={{
					...kronaWidgetListItemSx,
					py: 0.75,
					px: 1.25,
					display: 'flex',
					alignItems: 'center',
					gap: 1.25,
					boxSizing: 'border-box',
				}}
			>
				<Skeleton
					variant="circular"
					animation="wave"
					sx={{ ...kronaSkeletonSx, width: 22, height: 22, flexShrink: 0 }}
				/>
				<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.35 }}>
					<LineSkeleton width="45%" height={14} />
					<LineSkeleton width={28} height={10} />
				</Box>
				<LineSkeleton width={44} height={10} />
			</Box>
		</Box>
	);
}
