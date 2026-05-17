'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Sheet from '@mui/joy/Sheet';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { usePomodoroStats } from '@/components/PomodoroContext';
import { kronaTabBarSx, kronaWidgetCardSx } from '@/lib/kronaStyles';
import dayjs from 'dayjs';
import { supabase } from '@/lib/supabaseClient';

const theme = extendTheme({
	colorSchemes: {
		light: {
			palette: {
				primary: {
					50: '#f0f4ff',
					100: '#e0e9ff',
					200: '#c7d7fe',
					300: '#a5b8fc',
					400: '#8491f8',
					500: '#6366f1',
					600: '#534FFF',
					700: '#4338ca',
					800: '#3730a3',
					900: '#312e81',
				},
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

type PeriodKey = 'week' | 'month' | 'quarter' | 'year';

type TaskMetricRow = {
	id: string;
	project_id: string | null;
	time_assigned_minutes: number | null;
	total_time_worked_minutes: number | null;
	deadline: string | null;
	created_at: string;
	updated_at: string;
	status?: string;
};

function buildChartDays(
	period: PeriodKey,
	byDate: Map<string, { workSeconds: number; restSeconds: number }>,
	now: dayjs.Dayjs,
): Array<{ label: string; workHours: number }> {
	if (period === 'year') {
		return Array.from({ length: 12 }, (_, i) => {
			const mStart = now.subtract(11 - i, 'month').startOf('month');
			const mEnd = mStart.endOf('month');
			let workSeconds = 0;
			byDate.forEach((totals, key) => {
				const d = dayjs(key);
				if (
					(d.isAfter(mStart) || d.isSame(mStart, 'day')) &&
					(d.isBefore(mEnd) || d.isSame(mEnd, 'day'))
				) {
					workSeconds += totals.workSeconds;
				}
			});
			return {
				label: mStart.format('MMM'),
				workHours: Number((workSeconds / 3600).toFixed(2)),
			};
		});
	}

	if (period === 'quarter') {
		return Array.from({ length: 13 }, (_, i) => {
			const wStart = now.subtract(12 - i, 'week').startOf('week');
			let workSeconds = 0;
			for (let d = 0; d < 7; d++) {
				const key = wStart.add(d, 'day').format('YYYY-MM-DD');
				if (byDate.has(key)) workSeconds += byDate.get(key)!.workSeconds;
			}
			return {
				label: wStart.format('MMM D'),
				workHours: Number((workSeconds / 3600).toFixed(2)),
			};
		});
	}

	const barCount = period === 'week' ? 7 : 30;
	return Array.from({ length: barCount }, (_, i) => {
		const d = now.subtract(barCount - 1 - i, 'day');
		const key = d.format('YYYY-MM-DD');
		const entry = byDate.get(key);
		return {
			label: period === 'week' ? d.format('ddd') : d.format('D'),
			workHours: entry ? Number((entry.workSeconds / 3600).toFixed(2)) : 0,
		};
	});
}

function WorkHoursChart({
	days,
	periodLabel,
}: {
	days: Array<{ label: string; workHours: number }>;
	periodLabel: string;
}) {
	const max = Math.max(...days.map((d) => d.workHours), 0.25);
	return (
		<Box sx={{ ...kronaWidgetCardSx, mt: 3, p: 3, height: 'auto' }}>
			<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 2 }}>
				Focus time · {periodLabel}
			</Typography>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'flex-end',
					gap: 1,
					height: 140,
				}}
			>
				{days.map((d, i) => (
					<Box
						key={`${d.label}-${i}`}
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							gap: 0.75,
							height: '100%',
							justifyContent: 'flex-end',
						}}
					>
						<Box
							sx={{
								width: '100%',
								maxWidth: 48,
								height: `${Math.max(4, (d.workHours / max) * 100)}%`,
								borderRadius: '8px',
								background: 'var(--krona-accent-gradient)',
								opacity: d.workHours > 0 ? 1 : 0.25,
							}}
						/>
						<Typography
							level="body-xs"
							sx={{ color: 'var(--krona-text-muted)', fontSize: 11 }}
						>
							{d.label}
						</Typography>
					</Box>
				))}
			</Box>
		</Box>
	);
}

export default function App() {
	const [selectedPeriod, setSelectedPeriod] = React.useState<PeriodKey>('week');
	const { todayTotal } = usePomodoroStats();
	const [metrics, setMetrics] = React.useState({
		avgDailyWorkHours: 0,
		avgDailyRestHours: 0,
		bestFocusPeriod: '--',
		tasksFinished: 0,
		projectsFinished: 0,
		taskDeliveryAvgHours: 0,
		projectDeliveryAvgHours: 0,
		productivityScore: 'N/A',
		timerSessions: 0,
		totalFocusHours: 0,
		activeProjects: 0,
		chartDays: [] as Array<{ label: string; workHours: number }>,
	});

	const periods = [
		{ key: 'week' as const, label: 'Last week' },
		{ key: 'month' as const, label: 'Last month' },
		{ key: 'quarter' as const, label: 'Last quarter' },
		{ key: 'year' as const, label: 'Last year' },
	];

	const toHours = (minutes: number) => minutes / 60;
	const avg = (arr: number[]) =>
		arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
	const clamp = (value: number, min: number, max: number) =>
		Math.max(min, Math.min(max, value));

	const loadMetrics = React.useCallback(async () => {
		try {
			const { data: userRes } = await supabase.auth.getUser();
			if (!userRes.user) return;

				const now = dayjs();
				let start = now.subtract(7, 'day');
				if (selectedPeriod === 'month') start = now.subtract(1, 'month');
				if (selectedPeriod === 'quarter') start = now.subtract(3, 'month');
				if (selectedPeriod === 'year') start = now.subtract(1, 'year');

				const startIso = start.toISOString();
				const startDate = start.format('YYYY-MM-DD');

				const { data: sessionRows } = await supabase
					.from('sessions')
					.select('duration_seconds,session_kind,started_at')
					.eq('user_id', userRes.user.id)
					.gte('started_at', startIso);

				const { data: projectRows } = await supabase
					.from('projects')
					.select('id,time_worked_minutes')
					.eq('user_id', userRes.user.id)
					.gte('created_at', startIso);

				const { data: workRows } = await supabase
					.from('work')
					.select('work_date,hours_worked_daily,hours_rested_daily')
					.eq('user_id', userRes.user.id)
					.gte('work_date', startDate);

				let taskRows: TaskMetricRow[] | null = null;
				const taskQuery = await supabase
					.from('tasks')
					.select(
						'id,project_id,time_assigned_minutes,total_time_worked_minutes,deadline,created_at,updated_at,status',
					)
					.eq('user_id', userRes.user.id)
					.gte('created_at', startIso);
				taskRows = taskQuery.data as TaskMetricRow[] | null;
				if (taskQuery.error) {
					const fallback = await supabase
						.from('tasks')
						.select(
							'id,project_id,time_assigned_minutes,total_time_worked_minutes,deadline,created_at,updated_at',
						)
						.eq('user_id', userRes.user.id)
						.gte('created_at', startIso);
					taskRows = fallback.data as TaskMetricRow[] | null;
				}

				// Sync daily behavior to backend work table from sessions.
				const byDate = new Map<
					string,
					{ workSeconds: number; restSeconds: number }
				>();
				(sessionRows || []).forEach((row) => {
					const key = dayjs(row.started_at).format('YYYY-MM-DD');
					if (!byDate.has(key)) byDate.set(key, { workSeconds: 0, restSeconds: 0 });
					const entry = byDate.get(key)!;
					if (row.session_kind === 'work') {
						entry.workSeconds += Number(row.duration_seconds || 0);
					} else {
						entry.restSeconds += Number(row.duration_seconds || 0);
					}
				});
				const dailyRows = [...byDate.entries()].map(([work_date, totals]) => ({
					user_id: userRes.user.id,
					work_date,
					hours_worked_daily: Number((totals.workSeconds / 3600).toFixed(2)),
					hours_rested_daily: Number((totals.restSeconds / 3600).toFixed(2)),
				}));
				if (dailyRows.length > 0) {
					await supabase.from('work').upsert(dailyRows, {
						onConflict: 'user_id,work_date',
					});
				}

				const effectiveWorkRows =
					workRows && workRows.length > 0
						? workRows
						: dailyRows.map((r) => ({
								work_date: r.work_date,
								hours_worked_daily: r.hours_worked_daily,
								hours_rested_daily: r.hours_rested_daily,
						  }));

				const avgDailyWorkHours = avg(
					effectiveWorkRows.map((r) => Number(r.hours_worked_daily || 0)),
				);
				const avgDailyRestHours = avg(
					effectiveWorkRows.map((r) => Number(r.hours_rested_daily || 0)),
				);

				// Best focus period from work sessions by hour bucket.
				const focusBuckets = Array.from({ length: 24 }, () => 0);
				(sessionRows || []).forEach((row) => {
					if (row.session_kind !== 'work') return;
					const hour = dayjs(row.started_at).hour();
					focusBuckets[hour] += Number(row.duration_seconds || 0);
				});
				const bestHour = focusBuckets.reduce(
					(bestIdx, val, idx, arr) => (val > arr[bestIdx] ? idx : bestIdx),
					0,
				);
				const hasFocusData = focusBuckets.some((v) => v > 0);
				const bestFocusPeriod = hasFocusData
					? `${String(bestHour).padStart(2, '0')}:00 to ${String(
							(bestHour + 1) % 24,
					  ).padStart(2, '0')}:00`
					: '--';

				const allTasks = taskRows || [];
				const doneTasks = allTasks.filter((t) =>
					t.status
						? t.status === 'done'
						: Number(t.total_time_worked_minutes || 0) >=
								Number(t.time_assigned_minutes || 0) &&
						  Number(t.time_assigned_minutes || 0) > 0,
				);
				const tasksFinished = doneTasks.length;
				const taskDeliveryAvgHours = toHours(
					avg(doneTasks.map((t) => Number(t.total_time_worked_minutes || 0))),
				);

				const tasksByProject = new Map<string, typeof allTasks>();
				allTasks.forEach((task) => {
					if (!task.project_id) return;
					if (!tasksByProject.has(task.project_id))
						tasksByProject.set(task.project_id, []);
					tasksByProject.get(task.project_id)!.push(task);
				});
				const finishedProjectIds = [...tasksByProject.entries()]
					.filter(
						([, tasks]) =>
							tasks.length > 0 &&
							tasks.every((t) =>
								t.status
									? t.status === 'done'
									: Number(t.total_time_worked_minutes || 0) >=
											Number(t.time_assigned_minutes || 0) &&
									  Number(t.time_assigned_minutes || 0) > 0,
							),
					)
					.map(([projectId]) => projectId);

				const projectsFinished = finishedProjectIds.length;
				const projectDeliveryHours = finishedProjectIds.map((projectId) => {
					const project = (projectRows || []).find((p) => p.id === projectId);
					if (project && Number(project.time_worked_minutes || 0) > 0) {
						return toHours(Number(project.time_worked_minutes || 0));
					}
					const taskMinutes = avg(
						(tasksByProject.get(projectId) || []).map((t) =>
							Number(t.total_time_worked_minutes || 0),
						),
					);
					return toHours(taskMinutes);
				});
				const projectDeliveryAvgHours = avg(projectDeliveryHours);

				const completionRate =
					allTasks.length > 0 ? tasksFinished / allTasks.length : 0;
				const restBalance = clamp(avgDailyRestHours > 0 ? 1 : 0.6, 0, 1);
				const workConsistency = clamp(avgDailyWorkHours / 6, 0, 1);
				const score =
					completionRate * 50 + workConsistency * 35 + restBalance * 15;
				const productivityScore =
					score >= 80
						? 'Excellent'
						: score >= 60
							? 'Good'
							: score >= 40
								? 'Fair'
								: 'Needs work';

				const workSessionRows = (sessionRows || []).filter(
					(r) => r.session_kind === 'work',
				);
				const timerSessions = workSessionRows.length;
				const totalFocusHours =
					workSessionRows.reduce(
						(s, r) => s + Number(r.duration_seconds || 0),
						0,
					) / 3600;
				const activeProjects = (projectRows || []).length;
				const chartDays = buildChartDays(selectedPeriod, byDate, now);

			setMetrics({
				avgDailyWorkHours:
					avgDailyWorkHours > 0
						? avgDailyWorkHours
						: totalFocusHours /
								Math.max(
									1,
									new Set(
										workSessionRows.map((r) =>
											dayjs(r.started_at).format('YYYY-MM-DD'),
										),
									).size,
								),
				avgDailyRestHours,
				bestFocusPeriod,
				tasksFinished,
				projectsFinished,
				taskDeliveryAvgHours,
				projectDeliveryAvgHours,
				productivityScore,
				timerSessions,
				totalFocusHours,
				activeProjects,
				chartDays,
			});
		} catch {
			/* ignore */
		}
	}, [selectedPeriod]);

	React.useEffect(() => {
		void loadMetrics();
		const refresh = () => void loadMetrics();
		window.addEventListener('krona:sessions-updated', refresh);
		window.addEventListener('krona:tasks-updated', refresh);
		window.addEventListener('focus', refresh);
		return () => {
			window.removeEventListener('krona:sessions-updated', refresh);
			window.removeEventListener('krona:tasks-updated', refresh);
			window.removeEventListener('focus', refresh);
		};
	}, [loadMetrics]);

	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					bgcolor: 'background.body',
					position: 'relative',
					overflow: 'hidden',
				}}
			>
				{/* Background Video */}
				<Background />

				{/* Sidebar */}
				{/* Main Content */}
				<Box
					className="krona-main-content"
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						position: 'relative',
						zIndex: 1,
					}}
				>
					{/* Top Bar */}
					<Top title="Performance" />

					{/* Tabs Section */}
						<Box sx={{ px: { xs: 2, md: 0 }, pt: { xs: 2, md: 0 } }}>
						{/* Time Period Selector */}
						<Box
							sx={{
								display: 'flex',
								flexDirection: { xs: 'column', md: 'row' },
								justifyContent: 'center',
								alignItems: 'center',
								width: '100%',
								mb: 4,
							}}
						>
							<Box sx={{ ...kronaTabBarSx, width: { xs: '100%', md: 600 } }}>
								{periods.map((period) => (
									<Box
										key={period.key}
										component="button"
										type="button"
										className="krona-timer-tab"
										onClick={() => setSelectedPeriod(period.key)}
										sx={{
											flex: 1,
											border: 'none',
											cursor: 'pointer',
											fontWeight: 600,
											fontSize: 13,
											borderRadius: '999px',
											px: 1.5,
											color: 'var(--krona-text)',
											fontFamily: 'Poppins, sans-serif',
											background:
												selectedPeriod === period.key
													? 'var(--krona-accent-gradient)'
													: 'transparent',
											'&:hover': {
												background:
													selectedPeriod === period.key
														? 'var(--krona-accent-gradient-hover)'
														: 'var(--krona-secondary-bg)',
											},
										}}
									>
										{period.label}
									</Box>
								))}
							</Box>
						</Box>

						<WorkHoursChart
							days={metrics.chartDays}
							periodLabel={periods.find((p) => p.key === selectedPeriod)?.label ?? ''}
						/>

						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
								gap: 2,
								mt: 3,
							}}
						>
							<Sheet sx={{ ...kronaWidgetCardSx, p: 2, height: 'auto' }}>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
									Timer sessions ({selectedPeriod})
								</Typography>
								<Typography level="h3" sx={{ color: 'var(--krona-text)', mt: 0.5 }}>
									{metrics.timerSessions}
								</Typography>
							</Sheet>
							<Sheet sx={{ ...kronaWidgetCardSx, p: 2, height: 'auto' }}>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
									Total focus (period)
								</Typography>
								<Typography level="h3" sx={{ color: 'var(--krona-text)', mt: 0.5 }}>
									{metrics.totalFocusHours.toFixed(1)} hrs
								</Typography>
							</Sheet>
							<Sheet sx={{ ...kronaWidgetCardSx, p: 2, height: 'auto' }}>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
									Today (live timer)
								</Typography>
								<Typography level="h3" sx={{ color: 'var(--krona-text)', mt: 0.5 }}>
									{(todayTotal.work / 3600).toFixed(1)} hrs work ·{' '}
									{(todayTotal.rest / 3600).toFixed(1)} hrs rest
								</Typography>
							</Sheet>
						</Box>

						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
								gap: 2,
								mt: 3,
							}}
						>
							<Sheet sx={{ ...kronaWidgetCardSx, p: 2.5, height: 'auto' }}>
								<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 1 }}>
									Projects & tasks
								</Typography>
								<Typography level="body-md" sx={{ color: 'var(--krona-text-muted)' }}>
									{metrics.activeProjects} active projects · {metrics.tasksFinished}{' '}
									tasks completed · {metrics.projectsFinished} projects finished
								</Typography>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mt: 1 }}>
									Avg delivery {metrics.taskDeliveryAvgHours.toFixed(1)} hrs/task ·{' '}
									{metrics.projectDeliveryAvgHours.toFixed(1)} hrs/project
								</Typography>
							</Sheet>
							<Sheet sx={{ ...kronaWidgetCardSx, p: 2.5, height: 'auto' }}>
								<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 1 }}>
									Focus insights
								</Typography>
								<Typography level="body-md" sx={{ color: 'var(--krona-text-muted)' }}>
									Best focus: {metrics.bestFocusPeriod} · Productivity:{' '}
									{metrics.productivityScore}
								</Typography>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mt: 1 }}>
									Avg {metrics.avgDailyWorkHours.toFixed(1)} hrs work /{' '}
									{metrics.avgDailyRestHours.toFixed(1)} hrs rest per day
								</Typography>
							</Sheet>
						</Box>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
