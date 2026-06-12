'use client';

import * as React from 'react';
import { Box, LinearProgress, Typography } from '@mui/joy';
import { usePomodoroStats } from '@/components/PomodoroContext';
import { useTodayTasksFinished } from '@/components/dashboard/useDashboardPerformance';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import {
	kronaWidgetMetricUnitSx,
	kronaWidgetMetricValueCompactSx,
} from '@/lib/kronaStyles';
import { supabase } from '@/lib/supabaseClient';
import {
	aggregateProgressPercent,
	DAILY_CHALLENGE_TITLE,
	fetchDailyChallenges,
	syncDailyChallengeProgress,
} from '@/lib/challenges';
import { secondsToDisplayHours } from '@/lib/taskTime';
import { useVacationMode } from '@/components/VacationModeContext';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { Palmtree } from 'lucide-react';
import { VACATION_MODE_EMPTY_MESSAGE } from '@/lib/vacationMode';

function TodayProgressStat({
	label,
	value,
	unit,
}: {
	label: string;
	value: string;
	unit?: string;
}) {
	return (
		<Box
			sx={{
				flex: 1,
				minWidth: 0,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				gap: 0.75,
				textAlign: 'center',
			}}
		>
			<Typography
				level="body-xs"
				sx={{
					color: 'var(--krona-text-muted)',
					textTransform: 'uppercase',
					letterSpacing: '0.06em',
					fontWeight: 600,
					fontSize: 10,
					lineHeight: 1.3,
				}}
			>
				{label}
			</Typography>
			<Typography
				level="h2"
				sx={{
					...kronaWidgetMetricValueCompactSx,
					whiteSpace: 'nowrap',
				}}
			>
				{value}
				{unit ? (
					<Typography component="span" sx={kronaWidgetMetricUnitSx}>
						{' '}
						{unit}
					</Typography>
				) : null}
			</Typography>
		</Box>
	);
}

function TodayProgressDivider() {
	return (
		<Box
			sx={{
				width: '1px',
				height: 48,
				alignSelf: 'center',
				flexShrink: 0,
				bgcolor: 'var(--krona-surface-border)',
			}}
		/>
	);
}

export default function DashboardTodayProgressWidget() {
	const { active: vacationActive } = useVacationMode();
	const { todayTotal } = usePomodoroStats();
	const tasksFinished = useTodayTasksFinished();
	const [challengeProgress, setChallengeProgress] = React.useState(0);

	const safeToday =
		todayTotal && typeof todayTotal === 'object' && 'work' in todayTotal
			? todayTotal
			: { work: 0, rest: 0 };

	const workHrs = secondsToDisplayHours(safeToday.work);
	const restHrs = secondsToDisplayHours(safeToday.rest);

	const reloadChallengeProgress = React.useCallback(async () => {
		if (vacationActive) {
			setChallengeProgress(0);
			return;
		}
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			setChallengeProgress(0);
			return;
		}

		const rows = await fetchDailyChallenges({ userId: user.id });
		setChallengeProgress(aggregateProgressPercent(rows));

		void (async () => {
			await syncDailyChallengeProgress(undefined, { userId: user.id });
			const fresh = await fetchDailyChallenges({ userId: user.id });
			setChallengeProgress(aggregateProgressPercent(fresh));
		})();
	}, [vacationActive]);

	React.useEffect(() => {
		void reloadChallengeProgress();
		const onRefresh = () => {
			void reloadChallengeProgress();
		};
		window.addEventListener('krona:challenges-updated', onRefresh);
		window.addEventListener('krona:tasks-updated', onRefresh);
		window.addEventListener('krona:sessions-updated', onRefresh);
		window.addEventListener('krona:vacation-updated', onRefresh);
		window.addEventListener('focus', onRefresh);
		return () => {
			window.removeEventListener('krona:challenges-updated', onRefresh);
			window.removeEventListener('krona:tasks-updated', onRefresh);
			window.removeEventListener('krona:sessions-updated', onRefresh);
			window.removeEventListener('krona:vacation-updated', onRefresh);
			window.removeEventListener('focus', onRefresh);
		};
	}, [reloadChallengeProgress]);

	return (
		<DashboardWidgetShell
			id="work-hours"
			sx={{
				minHeight: 0,
				height: { md: '100%' },
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'center',
				pb: '24px',
			}}
		>
			<DashboardWidgetHeader
				widgetId="work-hours"
				title="Today's Progress"
				href="/challenges"
				navHint="View challenges"
				mb={1.5}
			/>

			{vacationActive ? (
				<DashboardWidgetEmpty icon={Palmtree}>{VACATION_MODE_EMPTY_MESSAGE}</DashboardWidgetEmpty>
			) : (
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						alignItems: 'center',
						gap: { xs: 1.5, md: 2.5 },
						minHeight: 0,
					}}
				>
					<TodayProgressStat label="Time worked" value={workHrs} unit="hrs" />
					<TodayProgressDivider />
					<TodayProgressStat label="Hours rested" value={restHrs} unit="hrs" />
					<TodayProgressDivider />
					<TodayProgressStat label="Tasks finished" value={String(tasksFinished)} />
				</Box>
			)}

			<Box sx={{ mt: 2, width: '100%', display: vacationActive ? 'none' : 'block' }}>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1,
						mb: 0.75,
					}}
				>
					<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', fontWeight: 600 }}>
						{DAILY_CHALLENGE_TITLE}
					</Typography>
					<Typography level="body-xs" sx={{ color: 'var(--krona-text)', fontWeight: 600 }}>
						{challengeProgress}%
					</Typography>
				</Box>
				<LinearProgress
					determinate
					value={challengeProgress}
					sx={{
						'--LinearProgress-radius': '999px',
						'--LinearProgress-thickness': '16px',
						bgcolor: 'rgba(255,255,255,0.08)',
						'& .MuiLinearProgress-bar': {
							background: 'var(--krona-accent-gradient)',
						},
					}}
				/>
			</Box>
		</DashboardWidgetShell>
	);
}
