'use client';

import { Box, Skeleton, Sheet } from '@mui/joy';
import { DAILY_CHALLENGE_TITLE } from '@/lib/challenges';
import { kronaSkeletonSx, kronaWidgetCardSx } from '@/lib/kronaStyles';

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
				borderRadius: 10,
				...sx,
			}}
		/>
	);
}

function GoalCardSkeleton({ titleWidth }: { titleWidth: string }) {
	return (
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				position: 'relative',
				p: 2,
				pt: 1.5,
				pointerEvents: 'none',
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, pr: 4 }}>
				<Skeleton
					variant="rectangular"
					animation="wave"
					sx={{
						...kronaSkeletonSx,
						width: 40,
						height: 40,
						borderRadius: '16px',
						flexShrink: 0,
					}}
				/>
				<Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
					<LineSkeleton width={titleWidth} height={16} />
					<LineSkeleton width="42%" height={12} />
				</Box>
			</Box>
			<Skeleton
				variant="circular"
				animation="wave"
				sx={{
					...kronaSkeletonSx,
					position: 'absolute',
					top: 12,
					right: 12,
					width: 28,
					height: 28,
				}}
			/>
		</Sheet>
	);
}

export default function ChallengesPageSkeleton() {
	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', lg: '1.05fr 0.95fr' },
				gap: { xs: 3, lg: 4 },
				alignItems: 'start',
				flex: 1,
			}}
			aria-busy
			aria-label={`Loading ${DAILY_CHALLENGE_TITLE}`}
		>
			<Box sx={{ minWidth: 0 }}>
				<Box sx={{ mb: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
					<LineSkeleton width="52%" height={22} sx={{ maxWidth: 280 }} />
					<LineSkeleton width="92%" height={12} sx={{ maxWidth: 420 }} />
					<LineSkeleton width="78%" height={12} sx={{ maxWidth: 360 }} />
				</Box>

				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
					<GoalCardSkeleton titleWidth="68%" />
					<GoalCardSkeleton titleWidth="54%" />
				</Box>
			</Box>

			<Sheet
				sx={{
					...kronaWidgetCardSx,
					p: { xs: 2, md: 2.5 },
					minHeight: { lg: 420 },
					display: 'flex',
					flexDirection: 'column',
					pointerEvents: 'none',
				}}
			>
				<LineSkeleton width="48%" height={16} sx={{ mb: 2 }} />
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 2,
					}}
				>
					<Skeleton
						variant="rectangular"
						animation="wave"
						sx={{
							...kronaSkeletonSx,
							width: '100%',
							maxWidth: 360,
							aspectRatio: '4 / 3',
							borderRadius: '24px',
						}}
					/>
					<LineSkeleton width="56%" height={20} sx={{ maxWidth: 220 }} />
					<LineSkeleton width={112} height={32} sx={{ borderRadius: '999px' }} />
				</Box>
			</Sheet>
		</Box>
	);
}
