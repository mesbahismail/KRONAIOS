'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/joy';
import { ArrowDown, ArrowUp, BarChart3, Palmtree } from 'lucide-react';
import { useVacationMode } from '@/components/VacationModeContext';
import { VACATION_MODE_EMPTY_MESSAGE } from '@/lib/vacationMode';
import { usePomodoroStats } from '@/components/PomodoroContext';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import {
	kronaWidgetMetricUnitSx,
	kronaWidgetMetricValueSx,
} from '@/lib/kronaStyles';
import { computeWorkTrendVsPreviousDay } from '@/lib/performanceMetrics';
import { formatDecimalHours } from '@/lib/taskTime';
import { readInProgressWorkSeconds } from '@/lib/sessionSync';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import { useAiChat } from '@/components/ai/AiChatProvider';

const TREND_UP_COLOR = 'rgba(144, 238, 144, 0.95)';
const TREND_DOWN_COLOR = 'rgba(255, 120, 120, 0.95)';

export default function DashboardPerformanceWidget() {
	const { isDesktopDashboard } = useKronaLayoutMode();
	const { hasAccess } = useAiChat();
	const locked = hasAccess === false;
	const { active: vacationActive } = useVacationMode();
	const { last7Days } = usePomodoroStats();

	const avgHours = React.useMemo(() => {
		const days = Array.isArray(last7Days) ? last7Days : [];
		const inProgress = readInProgressWorkSeconds();
		const totalWorkSec = days.reduce(
			(s, d, i) => s + (d.work || 0) + (i === 0 ? inProgress : 0),
			0,
		);
		return formatDecimalHours(totalWorkSec / 7 / 3600);
	}, [last7Days]);

	const trend = React.useMemo(
		() => computeWorkTrendVsPreviousDay(last7Days),
		[last7Days],
	);

	const hasData = React.useMemo(() => {
		const days = Array.isArray(last7Days) ? last7Days : [];
		return (
			days.some((d) => (d.work || 0) > 0) || readInProgressWorkSeconds() > 0
		);
	}, [last7Days]);

	return (
		<DashboardWidgetShell
			id="performance"
			sx={{
				minHeight: 0,
				height: isDesktopDashboard ? '100%' : 'auto',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<DashboardWidgetHeader
				widgetId="performance"
				title="My performance"
				href={locked ? '/subscribe?feature=performance' : '/performance'}
			/>
			<Box
				sx={{
					flex: 1,
					minHeight: 0,
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'center',
					alignItems: 'center',
					textAlign: 'center',
				}}
			>
				{locked ? (
					<DashboardWidgetEmpty icon={BarChart3}>
						Track focus time with the timer to see your performance trends here.
					</DashboardWidgetEmpty>
				) : vacationActive ? (
					<DashboardWidgetEmpty icon={Palmtree}>
						{VACATION_MODE_EMPTY_MESSAGE}
					</DashboardWidgetEmpty>
				) : hasData ? (
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							gap: 1,
						}}
					>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
							<Typography
								level="h2"
								sx={{
									...kronaWidgetMetricValueSx,
									whiteSpace: 'nowrap',
								}}
							>
								{avgHours}
								<Typography component="span" sx={kronaWidgetMetricUnitSx}>
									{' '}
									Hrs
								</Typography>
							</Typography>
							{trend === 'up' ? (
								<Typography
									component="span"
									sx={{ color: TREND_UP_COLOR, display: 'flex' }}
									aria-label="Up from yesterday"
								>
									<ArrowUp size={28} strokeWidth={2.5} />
								</Typography>
							) : trend === 'down' ? (
								<Typography
									component="span"
									sx={{ color: TREND_DOWN_COLOR, display: 'flex' }}
									aria-label="Down from yesterday"
								>
									<ArrowDown size={28} strokeWidth={2.5} />
								</Typography>
							) : null}
						</Box>
						<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
							Average daily working time (7d)
						</Typography>
					</Box>
				) : (
					<DashboardWidgetEmpty icon={BarChart3}>
						Track focus time with the timer to see your performance trends here.
					</DashboardWidgetEmpty>
				)}
			</Box>
		</DashboardWidgetShell>
	);
}
