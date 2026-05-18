'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, IconButton, Typography } from '@mui/joy';
import { Moon, Settings } from 'lucide-react';
import {
	getRoutineTimeState,
	routineActivityEmoji,
	routineActivityLabel,
} from '@/lib/routine';
import { kronaSecondaryIconButtonSx, kronaWidgetListScrollSx } from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { RoutineListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import DashboardWidgetScrollArea from '@/components/dashboard/DashboardWidgetScrollArea';
import { useDashboardRoutine } from '@/components/dashboard/useDashboardRoutine';

function RoutineNowIndicator({ topPercent, timeLabel }: { topPercent: number; timeLabel: string }) {
	return (
		<Box
			sx={{
				position: 'absolute',
				left: 0,
				right: 0,
				top: `calc(${topPercent}% - 10px)`,
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				pointerEvents: 'none',
				zIndex: 2,
			}}
		>
			<Typography
				sx={{
					flexShrink: 0,
					color: '#fff',
					fontWeight: 600,
					fontFamily: 'Poppins, sans-serif',
					fontSize: 11,
					lineHeight: 1.2,
					background: 'var(--krona-accent-gradient)',
					borderRadius: '999px',
					px: 1,
					py: 0.35,
					minWidth: 44,
					textAlign: 'center',
				}}
			>
				{timeLabel}
			</Typography>
			<Box
				sx={{
					flex: 1,
					height: '2px',
					borderRadius: 1,
					background: 'linear-gradient(90deg, #fff 0%, #534fff 100%)',
				}}
			/>
		</Box>
	);
}

function RoutineList({ items }: { items: { time: string; activity: string }[] }) {
	return (
		<Box sx={kronaWidgetListScrollSx}>
			{items.map((item, idx) => (
				<Box
					key={`${item.time}-${idx}`}
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1,
						minHeight: 28,
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
						<Box
							component="span"
							sx={{
								fontSize: 18,
								lineHeight: 1,
								flexShrink: 0,
							}}
							aria-hidden
						>
							{routineActivityEmoji(item.activity)}
						</Box>
						<Typography
							level="body-sm"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 500,
								fontFamily: 'Poppins, sans-serif',
								lineHeight: 1.3,
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								whiteSpace: 'nowrap',
							}}
						>
							{routineActivityLabel(item.activity)}
						</Typography>
					</Box>
					<Typography
						level="body-xs"
						sx={{
							color: 'var(--krona-text-muted)',
							fontWeight: 500,
							fontFamily: 'Poppins, sans-serif',
							flexShrink: 0,
						}}
					>
						{item.time}
					</Typography>
				</Box>
			))}
		</Box>
	);
}

export default function DashboardRoutineWidget() {
	const { routine, loading } = useDashboardRoutine();
	const [now, setNow] = React.useState<Date | null>(null);

	React.useEffect(() => {
		setNow(new Date());
		const interval = setInterval(() => setNow(new Date()), 30_000);
		return () => clearInterval(interval);
	}, []);

	const timeState = React.useMemo(
		() => (now ? getRoutineTimeState(routine, now) : null),
		[routine, now],
	);

	return (
		<DashboardWidgetShell
			id="routine"
			sx={{
				minHeight: 0,
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<DashboardWidgetHeader
				widgetId="routine"
				title="Routine"
				href="/routine"
				mb={1}
				actions={
					<NextLink href="/routine/edit" style={{ display: 'inline-flex' }}>
						<IconButton
							component="span"
							size="sm"
							aria-label="Routine settings"
							sx={kronaSecondaryIconButtonSx}
						>
							<Settings size={18} />
						</IconButton>
					</NextLink>
				}
			/>

			{loading || !timeState ? (
				<Box sx={{ flex: 1, minHeight: 0 }}>
					<RoutineListSkeleton />
				</Box>
			) : timeState.isSleepMode ? (
				<DashboardWidgetEmpty icon={Moon}>Sleep mode</DashboardWidgetEmpty>
			) : (
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						position: 'relative',
						overflow: 'hidden',
					}}
				>
					<DashboardWidgetScrollArea
						sx={{
							height: '100%',
							position: 'relative',
							pr: 0.25,
						}}
					>
						<RoutineNowIndicator
							topPercent={timeState.lineTopPercent}
							timeLabel={timeState.currentTimeStr}
						/>
						<RoutineList items={timeState.safeRoutine} />
					</DashboardWidgetScrollArea>
				</Box>
			)}
		</DashboardWidgetShell>
	);
}
