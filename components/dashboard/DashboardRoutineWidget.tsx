'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, IconButton, Typography } from '@mui/joy';
import { Moon, Settings } from 'lucide-react';
import {
	formatRoutineItemTimeRange,
	formatTime12h,
	getRoutineTimeState,
	routineActivityEmoji,
	routineActivityLabel,
} from '@/lib/routine';
import { kronaSecondaryIconButtonSx, kronaWidgetListItemSx } from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { RoutineCurrentSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import { useDashboardRoutine } from '@/components/dashboard/useDashboardRoutine';
import { useAiChat } from '@/components/ai/AiChatProvider';

function RoutineEmoji({ activity, size = 28 }: { activity: string; size?: number }) {
	return (
		<Box
			component="span"
			sx={{
				fontSize: size,
				lineHeight: 1,
				flexShrink: 0,
				fontFamily:
					'"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
			}}
			aria-hidden
		>
			{routineActivityEmoji(activity)}
		</Box>
	);
}

const routineItemCardSx = {
	...kronaWidgetListItemSx,
	display: 'flex',
	alignItems: 'center',
	gap: 1.25,
	boxSizing: 'border-box',
} as const;

function RoutineCurrentBlock({
	activity,
	timeRange,
	timeLeftLabel,
	nextActivity,
	nextTime,
}: {
	activity: string;
	timeRange: string;
	timeLeftLabel: string;
	nextActivity: string | null;
	nextTime: string | null;
}) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
			<Box
				sx={{
					...routineItemCardSx,
					p: 1.5,
					minHeight: 72,
				}}
			>
				<RoutineEmoji activity={activity} />
				<Box sx={{ minWidth: 0, flex: 1 }}>
					<Typography
						level="title-sm"
						sx={{
							color: 'var(--krona-text)',
							fontWeight: 600,
							fontFamily: 'Poppins, sans-serif',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}
					>
						{routineActivityLabel(activity)}
					</Typography>
					<Typography
						level="body-xs"
						sx={{
							color: 'var(--krona-text-muted)',
							mt: 0.35,
							fontWeight: 500,
						}}
					>
						{timeRange}
					</Typography>
				</Box>
				<Typography
					level="body-xs"
					sx={{
						flexShrink: 0,
						color: '#fff',
						fontWeight: 600,
						fontFamily: 'Poppins, sans-serif',
						background: 'var(--krona-accent-gradient)',
						borderRadius: '999px',
						px: 1,
						py: 0.35,
						lineHeight: 1.2,
						whiteSpace: 'nowrap',
					}}
				>
					{timeLeftLabel}
				</Typography>
			</Box>

			{nextActivity && nextTime ? (
				<Box
					sx={{
						...routineItemCardSx,
						py: 0.75,
						px: 1.25,
						minWidth: 0,
					}}
				>
					<RoutineEmoji activity={nextActivity} size={22} />
					<Box sx={{ minWidth: 0, flex: 1 }}>
						<Typography
							level="title-sm"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 600,
								fontFamily: 'Poppins, sans-serif',
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								whiteSpace: 'nowrap',
								lineHeight: 1.25,
							}}
						>
							{routineActivityLabel(nextActivity)}
						</Typography>
					</Box>
					<Typography
						level="body-xs"
						sx={{
							flexShrink: 0,
							color: 'var(--krona-text-muted)',
							fontWeight: 500,
							lineHeight: 1.2,
							whiteSpace: 'nowrap',
						}}
					>
						{formatTime12h(nextTime)}
					</Typography>
				</Box>
			) : null}
		</Box>
	);
}

export default function DashboardRoutineWidget() {
	const { isDesktopDashboard } = useKronaLayoutMode();
	const { hasAccess } = useAiChat();
	const locked = hasAccess === false;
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

	const currentItem = timeState?.currentItem;
	const currentIndex = timeState?.currentItemIndex ?? -1;
	const nextItem = timeState?.nextItem;

	return (
		<DashboardWidgetShell
			id="routine"
			sx={{
				minHeight: 0,
				height: isDesktopDashboard ? '100%' : 'auto',
				display: 'flex',
				flexDirection: 'column',
				pb: '24px',
			}}
		>
			<DashboardWidgetHeader
				widgetId="routine"
				title="Routine"
				href={locked ? '/subscribe?feature=routine' : '/routine'}
				actions={
					locked ? null : (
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
					)
				}
			/>

			<Box
				sx={{
					flex: 1,
					minHeight: 0,
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'flex-start',
					pb: 1.5,
				}}
			>
				{locked ? (
					<DashboardWidgetEmpty icon={Moon}>No routine yet</DashboardWidgetEmpty>
				) : loading || !timeState ? (
					<RoutineCurrentSkeleton />
				) : routine.length === 0 ? (
					<DashboardWidgetEmpty icon={Moon}>No routine yet</DashboardWidgetEmpty>
				) : timeState.isSleepMode || !currentItem ? (
					<DashboardWidgetEmpty icon={Moon}>Sleep mode</DashboardWidgetEmpty>
				) : (
					<RoutineCurrentBlock
						activity={currentItem.activity}
						timeRange={formatRoutineItemTimeRange(
							currentItem,
							currentIndex,
							timeState.safeRoutine,
						)}
						timeLeftLabel={timeState.timeLeftLabel}
						nextActivity={nextItem?.activity ?? null}
						nextTime={nextItem?.time ?? null}
					/>
				)}
			</Box>
		</DashboardWidgetShell>
	);
}
