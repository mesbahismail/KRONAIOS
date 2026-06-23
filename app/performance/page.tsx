'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Sheet from '@mui/joy/Sheet';
import Skeleton from '@mui/joy/Skeleton';
import Tooltip from '@mui/joy/Tooltip';
import Background from '@/components/Background';
import Top from '@/components/Top';
import VacationModeBanner from '@/components/VacationModeBanner';
import { usePomodoroStats } from '@/components/PomodoroContext';
import { useVacationMode } from '@/components/VacationModeContext';
import {
	kronaSkeletonSx,
	kronaTabBarSx,
	kronaTabButtonSx,
	kronaWidgetCardSx,
	kronaWidgetMetricValueSx,
} from '@/lib/kronaStyles';
import dayjs from 'dayjs';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { countTasksFinishedInRange } from '@/lib/performanceMetrics';
import {
	applyInProgressWorkToDayTotals,
	buildSessionDayTotals,
	dailyWorkRowsFromSessionTotals,
	fetchMergedSessionsInRange,
	mergeSessionRows,
	readInProgressWorkSeconds,
	sessionCompletedAt,
	type SessionDayTotals,
	type SessionRow,
} from '@/lib/sessionSync';
import { formatDecimalHours } from '@/lib/taskTime';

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

type ChartDay = { label: string; workHours: number; restHours: number };

type PerformanceMetrics = {
	totalWorkHours: number;
	totalRestHours: number;
	tasksFinished: number;
	avgDailyWorkHours: number;
	bestFocusPeriod: string;
	trendWork: number;
	trendRest: number;
	trendAvgDaily: number;
	chartDays: ChartDay[];
	taskBreakdown: Array<{ taskId: string; name: string; hours: number }>;
};

function buildWeekDayTotalsFromStats(
	last7Days: Array<{ key: string; work: number; rest: number }>,
): Map<string, SessionDayTotals> {
	const byDate = new Map<string, SessionDayTotals>();
	for (const day of last7Days) {
		byDate.set(day.key, {
			workSeconds: day.work,
			restSeconds: day.rest,
		});
	}
	return byDate;
}

function mergeSessionDayTotals(
	primary: Map<string, SessionDayTotals>,
	secondary: Map<string, SessionDayTotals>,
): Map<string, SessionDayTotals> {
	const merged = new Map(primary);
	for (const [key, totals] of secondary) {
		const existing = merged.get(key) ?? { workSeconds: 0, restSeconds: 0 };
		merged.set(key, {
			workSeconds: Math.max(existing.workSeconds, totals.workSeconds),
			restSeconds: Math.max(existing.restSeconds, totals.restSeconds),
		});
	}
	return merged;
}

function pomodoroEntriesToSessionRows(
	entries: Array<{ timestamp: number; duration: number }>,
	kind: 'work' | 'rest',
): SessionRow[] {
	return entries
		.filter((entry) => entry.duration > 0)
		.map((entry) => ({
			duration_seconds: entry.duration,
			session_kind: kind,
			started_at: new Date(entry.timestamp - entry.duration * 1000).toISOString(),
		}));
}

function emptyMetricsForPeriod(period: PeriodKey): PerformanceMetrics {
	return {
		totalWorkHours: 0,
		totalRestHours: 0,
		tasksFinished: 0,
		avgDailyWorkHours: 0,
		bestFocusPeriod: '--' as string,
		trendWork: 0,
		trendRest: 0,
		trendAvgDaily: 0,
		chartDays: buildChartDays(period, new Map(), dayjs()),
		taskBreakdown: [],
	};
}

function buildChartDays(
	period: PeriodKey,
	byDate: Map<string, { workSeconds: number; restSeconds: number }>,
	now: dayjs.Dayjs,
): ChartDay[] {
	if (period === 'year') {
		return Array.from({ length: 12 }, (_, i) => {
			const mStart = now.subtract(11 - i, 'month').startOf('month');
			const mEnd = mStart.endOf('month');
			let workSeconds = 0;
			let restSeconds = 0;
			byDate.forEach((totals, key) => {
				const d = dayjs(key);
				if (
					(d.isAfter(mStart) || d.isSame(mStart, 'day')) &&
					(d.isBefore(mEnd) || d.isSame(mEnd, 'day'))
				) {
					workSeconds += totals.workSeconds;
					restSeconds += totals.restSeconds;
				}
			});
			return {
				label: mStart.format('MMM'),
				workHours: workSeconds / 3600,
				restHours: restSeconds / 3600,
			};
		});
	}

	if (period === 'quarter') {
		const periodStart = now.subtract(3, 'month').startOf('day');
		let weekStart = periodStart.startOf('week');
		const weeks: ChartDay[] = [];
		while (weekStart.isBefore(now) || weekStart.isSame(now, 'week')) {
			const weekEnd = weekStart.endOf('week');
			let workSeconds = 0;
			let restSeconds = 0;
			byDate.forEach((totals, key) => {
				const d = dayjs(key);
				if (d.isBefore(weekStart, 'day') || d.isAfter(weekEnd, 'day')) return;
				workSeconds += totals.workSeconds;
				restSeconds += totals.restSeconds;
			});
			weeks.push({
				label: weekStart.format('MMM D'),
				workHours: workSeconds / 3600,
				restHours: restSeconds / 3600,
			});
			weekStart = weekStart.add(1, 'week');
			if (weeks.length >= 15) break;
		}
		if (weeks.length === 0) {
			weeks.push({
				label: now.startOf('week').format('MMM D'),
				workHours: 0,
				restHours: 0,
			});
		}
		return weeks;
	}

	const barCount = period === 'week' ? 7 : 30;
	return Array.from({ length: barCount }, (_, i) => {
		const d = now.subtract(barCount - 1 - i, 'day');
		const key = d.format('YYYY-MM-DD');
		const entry = byDate.get(key);
		return {
			label: period === 'week' ? d.format('ddd') : d.format('D'),
			workHours: entry ? entry.workSeconds / 3600 : 0,
			restHours: entry ? entry.restSeconds / 3600 : 0,
		};
	});
}

function TrendBadge({ delta }: { delta: number }) {
	if (!Number.isFinite(delta) || delta === 0) return null;
	const up = delta > 0;
	return (
		<Box
			component="span"
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: 0.25,
				ml: 0.75,
				color: up ? '#4ade80' : '#f87171',
				fontSize: 13,
				fontWeight: 600,
			}}
		>
			{up ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
			{Math.abs(delta).toFixed(1)}%
		</Box>
	);
}

function PerformanceChartSkeleton({ barCount }: { barCount: number }) {
	const barAreaHeight = 200;
	return (
		<Box
			sx={{
				...kronaWidgetCardSx,
				p: 3,
				flex: '1 1 auto',
				minHeight: 300,
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Skeleton
				variant="rectangular"
				sx={{ ...kronaSkeletonSx, width: '38%', maxWidth: 220, height: 20, mb: 2, borderRadius: 8 }}
			/>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'flex-end',
					gap: { xs: 0.5, sm: 1 },
					height: barAreaHeight,
					flex: 1,
				}}
			>
				{Array.from({ length: barCount }, (_, i) => (
					<Box
						key={i}
						sx={{
							flex: 1,
							minWidth: 0,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'flex-end',
							gap: 0.75,
							height: barAreaHeight,
						}}
					>
						<Skeleton
							variant="rectangular"
							sx={{
								...kronaSkeletonSx,
								width: '100%',
								maxWidth: 48,
								height: 24 + (i % 5) * 18,
								borderRadius: '8px',
							}}
						/>
						<Skeleton
							variant="rectangular"
							sx={{ ...kronaSkeletonSx, width: 16, height: 10, borderRadius: 4 }}
						/>
					</Box>
				))}
			</Box>
		</Box>
	);
}

function PerformanceMetricSkeleton() {
	return (
		<Sheet sx={{ ...kronaWidgetCardSx, p: 2.5, height: '100%' }}>
			<Skeleton
				variant="rectangular"
				sx={{ ...kronaSkeletonSx, width: '62%', height: 14, borderRadius: 6 }}
			/>
			<Skeleton
				variant="rectangular"
				sx={{ ...kronaSkeletonSx, width: '42%', height: 34, mt: 1.25, borderRadius: 8 }}
			/>
		</Sheet>
	);
}

const REST_BAR_GRADIENT =
	'linear-gradient(180deg, rgba(210, 210, 210, 0.72) 0%, rgba(130, 130, 130, 0.42) 100%)';

function WorkHoursChart({
	days,
	periodLabel,
	scrollable,
}: {
	days: ChartDay[];
	periodLabel: string;
	scrollable: boolean;
}) {
	const barAreaHeight = 200;
	const max = Math.max(...days.map((d) => d.workHours + d.restHours), 0.25);
	return (
		<Box
			sx={{
				...kronaWidgetCardSx,
				p: 3,
				flex: '1 1 auto',
				minHeight: 300,
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 2, flexShrink: 0 }}>
				Focus time · {periodLabel}
			</Typography>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'flex-end',
					gap: { xs: 0.5, sm: 1 },
					height: barAreaHeight,
					flexShrink: 0,
					overflowX: scrollable ? 'auto' : 'visible',
					pb: scrollable ? 0.5 : 0,
				}}
			>
				{days.map((d, i) => {
					const labelHeight = 22;
					const usableHeight = barAreaHeight - labelHeight - 6;
					const totalHours = d.workHours + d.restHours;
					const totalBarHeight =
						totalHours > 0
							? Math.max(8, (totalHours / max) * usableHeight)
							: 4;
					const workHeight =
						totalHours > 0
							? Math.max(d.workHours > 0 ? 3 : 0, (d.workHours / totalHours) * totalBarHeight)
							: 0;
					const restHeight =
						totalHours > 0
							? Math.max(d.restHours > 0 ? 3 : 0, (d.restHours / totalHours) * totalBarHeight)
							: 0;
					const tooltipTitle =
						totalHours > 0
							? `Worked: ${formatDecimalHours(d.workHours)}h · Rested: ${formatDecimalHours(d.restHours)}h`
							: 'No focus or rest time';

					return (
						<Box
							key={`${d.label}-${i}`}
							sx={{
								flex: scrollable ? '0 0 auto' : 1,
								minWidth: scrollable ? 36 : 0,
								width: scrollable ? 40 : undefined,
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'flex-end',
								gap: 0.75,
								height: barAreaHeight,
							}}
						>
							<Tooltip title={tooltipTitle} placement="top" variant="soft">
								<Box
									className="perf-bar-column"
									sx={{
										width: '100%',
										maxWidth: 48,
										height: totalBarHeight,
										display: 'flex',
										flexDirection: 'column',
										justifyContent: 'flex-end',
										cursor: 'default',
										transition: 'transform 0.15s ease, filter 0.15s ease',
										'&:hover': {
											transform: 'translateY(-2px)',
											filter: 'brightness(1.1)',
										},
									}}
								>
									{restHeight > 0 ? (
										<Box
											sx={{
												width: '100%',
												height: restHeight,
												background: REST_BAR_GRADIENT,
												borderRadius:
													workHeight > 0 ? '8px 8px 0 0' : '8px',
											}}
										/>
									) : null}
									{workHeight > 0 ? (
										<Box
											sx={{
												width: '100%',
												height: workHeight,
												borderRadius:
													restHeight > 0 ? '0 0 8px 8px' : '8px',
												background: 'var(--krona-accent-gradient)',
											}}
										/>
									) : null}
									{totalHours === 0 ? (
										<Box
											sx={{
												width: '100%',
												height: 4,
												borderRadius: '8px',
												background: 'var(--krona-accent-gradient)',
												opacity: 0.3,
											}}
										/>
									) : null}
								</Box>
							</Tooltip>
							<Typography
								level="body-xs"
								sx={{
									color: 'var(--krona-text-muted)',
									fontSize: 11,
									lineHeight: 1.2,
									textAlign: 'center',
								}}
							>
								{d.label}
							</Typography>
						</Box>
					);
				})}
			</Box>
		</Box>
	);
}

export default function App() {
	const { active: vacationActive, loading: vacationLoading } = useVacationMode();
	const { last7Days, sessions: pomodoroWorkSessions } = usePomodoroStats();
	const [selectedPeriod, setSelectedPeriod] = React.useState<PeriodKey>('week');
	const [metrics, setMetrics] = React.useState<PerformanceMetrics | null>(null);
	const [metricsLoading, setMetricsLoading] = React.useState(true);
	const [chartDays, setChartDays] = React.useState<ChartDay[]>(() =>
		buildChartDays('week', new Map(), dayjs()),
	);
	const loadMetricsIdRef = React.useRef(0);

	React.useEffect(() => {
		setChartDays(buildChartDays(selectedPeriod, new Map(), dayjs()));
	}, [selectedPeriod]);

	const periods = [
		{ key: 'week' as const, label: 'Last week' },
		{ key: 'month' as const, label: 'Last month' },
		{ key: 'quarter' as const, label: 'Last quarter' },
		{ key: 'year' as const, label: 'Last year' },
	];

	const avg = (arr: number[]) =>
		arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

	const loadMetrics = React.useCallback(async () => {
		if (vacationLoading) return;

		const loadId = ++loadMetricsIdRef.current;
		setMetricsLoading(true);
		try {
			if (vacationActive) {
				const empty = emptyMetricsForPeriod(selectedPeriod);
				if (loadId !== loadMetricsIdRef.current) return;
				setChartDays(empty.chartDays);
				setMetrics(empty);
				return;
			}

			const { data: userRes } = await supabase.auth.getUser();
			if (!userRes.user) {
				const empty = emptyMetricsForPeriod(selectedPeriod);
				if (loadId !== loadMetricsIdRef.current) return;
				setChartDays(empty.chartDays);
				setMetrics(empty);
				return;
			}

			const now = dayjs();
			let start = now.subtract(7, 'day');
			if (selectedPeriod === 'month') start = now.subtract(1, 'month');
			if (selectedPeriod === 'quarter') start = now.subtract(3, 'month');
			if (selectedPeriod === 'year') start = now.subtract(1, 'year');

			const startIso = start.toISOString();
			const startMs = start.valueOf();
			const userId = userRes.user.id;

			const [sessionRows, taskSessionRes, taskRes] = await Promise.all([
				fetchMergedSessionsInRange(userId, startIso, { awaitBackfill: false }),
				supabase
					.from('sessions')
					.select('task_id, duration_seconds, tasks(name)')
					.eq('user_id', userId)
					.eq('session_kind', 'work')
					.not('task_id', 'is', null)
					.gte('started_at', startIso),
				supabase
					.from('tasks')
					.select(
						'status, time_assigned_minutes, total_time_worked_minutes, updated_at',
					)
					.eq('user_id', userId)
					.gte('updated_at', startIso),
			]);

			const effectiveSessionRows: SessionRow[] = mergeSessionRows(
				sessionRows,
				pomodoroEntriesToSessionRows(pomodoroWorkSessions, 'work'),
			);

			const sessionByDate = buildSessionDayTotals(effectiveSessionRows);
			const byDate =
				selectedPeriod === 'week'
					? mergeSessionDayTotals(
							sessionByDate,
							buildWeekDayTotalsFromStats(last7Days),
						)
					: sessionByDate;
			applyInProgressWorkToDayTotals(byDate);

			const tasksFinished = countTasksFinishedInRange(taskRes.data ?? [], startMs);

			const dailyRows = dailyWorkRowsFromSessionTotals(userId, byDate);
			if (dailyRows.length > 0) {
				void supabase
					.from('work')
					.upsert(dailyRows, { onConflict: 'user_id,work_date' })
					.then(({ error }) => {
						if (error) {
							console.warn('[performance] work upsert failed:', error.message);
						}
					});
			}

			const effectiveWorkRows = dailyRows.map((r) => ({
				work_date: r.work_date,
				hours_worked_daily: r.hours_worked_daily,
				hours_rested_daily: r.hours_rested_daily,
			}));

			const avgDailyWorkHours = avg(
				effectiveWorkRows.map((r) => Number(r.hours_worked_daily || 0)),
			);

			const focusBuckets = Array.from({ length: 24 }, () => 0);
			effectiveSessionRows.forEach((row) => {
				if (row.session_kind !== 'work') return;
				const hour = dayjs(sessionCompletedAt(row)).hour();
				focusBuckets[hour] += Number(row.duration_seconds || 0);
			});
			const inProgressWork = readInProgressWorkSeconds();
			if (inProgressWork > 0) {
				focusBuckets[dayjs().hour()] += inProgressWork;
			}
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

			const totalWorkSeconds = [...byDate.values()].reduce(
				(sum, day) => sum + day.workSeconds,
				0,
			);
			const totalRestSeconds = [...byDate.values()].reduce(
				(sum, day) => sum + day.restSeconds,
				0,
			);
			const totalWorkHours = Number(formatDecimalHours(totalWorkSeconds / 3600));
			const totalRestHours = Number(formatDecimalHours(totalRestSeconds / 3600));
			const chartDays = buildChartDays(selectedPeriod, byDate, now);

			const periodMs = now.diff(start);
			const mid = start.add(periodMs / 2, 'millisecond');
			let firstWork = 0;
			let secondWork = 0;
			let firstRest = 0;
			let secondRest = 0;
			effectiveSessionRows.forEach((row) => {
				const at = dayjs(sessionCompletedAt(row));
				const dur = Number(row.duration_seconds || 0);
				const inSecond = at.isAfter(mid) || at.isSame(mid);
				if (row.session_kind === 'work') {
					if (inSecond) secondWork += dur;
					else firstWork += dur;
				} else {
					if (inSecond) secondRest += dur;
					else firstRest += dur;
				}
			});
			const pctDelta = (current: number, previous: number) =>
				previous > 0 ? ((current - previous) / previous) * 100 : 0;
			const firstAvgDaily = avg(
				effectiveWorkRows
					.filter((r) => dayjs(r.work_date).isBefore(mid, 'day'))
					.map((r) => Number(r.hours_worked_daily || 0)),
			);
			const secondAvgDaily = avg(
				effectiveWorkRows
					.filter(
						(r) =>
							dayjs(r.work_date).isAfter(mid, 'day') ||
							dayjs(r.work_date).isSame(mid, 'day'),
					)
					.map((r) => Number(r.hours_worked_daily || 0)),
			);
			const byTask = new Map<string, { name: string; seconds: number }>();
			(taskSessionRes.data || []).forEach((row) => {
				const taskId = row.task_id as string;
				if (!taskId) return;
				const linked = row.tasks as { name?: string } | { name?: string }[] | null;
				const taskName = Array.isArray(linked)
					? linked[0]?.name
					: linked?.name;
				const existing = byTask.get(taskId) ?? {
					name: taskName || 'Task',
					seconds: 0,
				};
				existing.seconds += Number(row.duration_seconds || 0);
				byTask.set(taskId, existing);
			});
			const taskBreakdown = [...byTask.entries()]
				.map(([taskId, entry]) => ({
					taskId,
					name: entry.name,
					hours: Number(formatDecimalHours(entry.seconds / 3600)),
				}))
				.sort((a, b) => b.hours - a.hours);

			if (loadId !== loadMetricsIdRef.current) return;

			setChartDays(chartDays);
			setMetrics({
				totalWorkHours,
				totalRestHours,
				tasksFinished,
				avgDailyWorkHours:
					avgDailyWorkHours > 0
						? avgDailyWorkHours
						: totalWorkHours /
								Math.max(
									1,
									[...byDate.values()].filter((d) => d.workSeconds > 0).length,
								),
				bestFocusPeriod,
				trendWork: pctDelta(secondWork, firstWork),
				trendRest: pctDelta(secondRest, firstRest),
				trendAvgDaily: pctDelta(secondAvgDaily, firstAvgDaily),
				chartDays,
				taskBreakdown,
			});
		} catch (error) {
			console.warn('[performance] loadMetrics failed:', error);
			if (loadId !== loadMetricsIdRef.current) return;
			const empty = emptyMetricsForPeriod(selectedPeriod);
			setChartDays(empty.chartDays);
			setMetrics(empty);
		} finally {
			if (loadId === loadMetricsIdRef.current) {
				setMetricsLoading(false);
			}
		}
	}, [
		last7Days,
		pomodoroWorkSessions,
		selectedPeriod,
		vacationActive,
		vacationLoading,
	]);

	React.useEffect(() => {
		void loadMetrics();
		const refresh = () => void loadMetrics();
		const onPageShow = (e: PageTransitionEvent) => {
			if (e.persisted) void loadMetrics();
		};
		const interval = window.setInterval(refresh, 30_000);
		window.addEventListener('krona:sessions-updated', refresh);
		window.addEventListener('krona:tasks-updated', refresh);
		window.addEventListener('krona:vacation-updated', refresh);
		window.addEventListener('focus', refresh);
		window.addEventListener('pageshow', onPageShow);
		return () => {
			window.clearInterval(interval);
			window.removeEventListener('krona:sessions-updated', refresh);
			window.removeEventListener('krona:tasks-updated', refresh);
			window.removeEventListener('krona:vacation-updated', refresh);
			window.removeEventListener('focus', refresh);
			window.removeEventListener('pageshow', onPageShow);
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

					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							minHeight: 0,
							height: 'calc(100vh - var(--krona-top-height, 60px) - var(--krona-top-gap, 24px))',
							px: { xs: 2, md: 0 },
							pt: { xs: 2, md: 0 },
							pb: 2,
							boxSizing: 'border-box',
						}}
					>
						<Box
							sx={{
								display: 'flex',
								justifyContent: 'center',
								width: '100%',
								mb: 2,
								flexShrink: 0,
							}}
						>
							<Box sx={{ ...kronaTabBarSx, width: { xs: '100%', md: 600 } }}>
								{periods.map((period) => (
									<Box
										key={period.key}
										component="button"
										type="button"
										className="krona-timer-tab"
										data-active={selectedPeriod === period.key ? 'true' : 'false'}
										onClick={() => setSelectedPeriod(period.key)}
										sx={{
											...kronaTabButtonSx(selectedPeriod === period.key),
											px: 1.5,
											fontSize: 13,
										}}
									>
										{period.label}
									</Box>
								))}
							</Box>
						</Box>

						<Box
							sx={{
								flex: 1,
								minHeight: 0,
								display: 'flex',
								flexDirection: 'column',
								gap: 2,
								overflowY: 'auto',
							}}
						>
							<VacationModeBanner />
							<WorkHoursChart
								days={chartDays}
								periodLabel={
									periods.find((p) => p.key === selectedPeriod)?.label ?? ''
								}
								scrollable={
									selectedPeriod === 'quarter' || selectedPeriod === 'year'
								}
							/>

							<Box
								sx={{
									display: 'grid',
									gridTemplateColumns: {
										xs: '1fr',
										sm: 'repeat(2, 1fr)',
										lg: 'repeat(3, 1fr)',
									},
									gap: 2,
									flex: '0 0 auto',
									minHeight: 0,
								}}
							>
								{metricsLoading || vacationLoading || !metrics ? (
									<>
										{Array.from({ length: 5 }, (_, i) => (
											<PerformanceMetricSkeleton key={`metric-skel-${i}`} />
										))}
										<Sheet
											sx={{
												...kronaWidgetCardSx,
												p: 2.5,
												height: '100%',
												minHeight: 120,
											}}
										>
											<Skeleton
												variant="rectangular"
												sx={{
													...kronaSkeletonSx,
													width: '48%',
													height: 14,
													borderRadius: 6,
												}}
											/>
											<Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
												{Array.from({ length: 3 }, (_, i) => (
													<Skeleton
														key={i}
														variant="rectangular"
														sx={{
															...kronaSkeletonSx,
															width: '100%',
															height: 14,
															borderRadius: 6,
														}}
													/>
												))}
											</Box>
										</Sheet>
									</>
								) : (
									<>
								{[
									{
										label: 'Time worked',
										value: `${formatDecimalHours(metrics.totalWorkHours)}h`,
										trend: metrics.trendWork,
									},
									{
										label: 'Time rested',
										value: `${formatDecimalHours(metrics.totalRestHours)}h`,
										trend: metrics.trendRest,
									},
									{
										label: 'Tasks finished',
										value: String(metrics.tasksFinished),
										trend: null,
									},
									{
										label: 'Average daily work hours',
										value: `${formatDecimalHours(metrics.avgDailyWorkHours)}h`,
										trend: metrics.trendAvgDaily,
									},
									{
										label: 'Best focus time',
										value: metrics.bestFocusPeriod,
										trend: null,
									},
								].map((card) => (
									<Sheet
										key={card.label}
										sx={{ ...kronaWidgetCardSx, p: 2.5, height: '100%' }}
									>
										<Typography
											level="body-sm"
											sx={{ color: 'var(--krona-text-muted)' }}
										>
											{card.label}
										</Typography>
										<Box
											sx={{
												display: 'flex',
												alignItems: 'baseline',
												mt: 0.75,
												flexWrap: 'wrap',
											}}
										>
											<Typography
												component="span"
												sx={{
													...kronaWidgetMetricValueSx,
													fontSize: { xs: 28, md: 34 },
												}}
											>
												{card.value}
											</Typography>
											<TrendBadge delta={card.trend ?? 0} />
										</Box>
									</Sheet>
								))}
								<Sheet
									sx={{
										...kronaWidgetCardSx,
										p: 2.5,
										height: '100%',
										display: 'flex',
										flexDirection: 'column',
										minHeight: 120,
									}}
								>
									<Typography
										level="body-sm"
										sx={{ color: 'var(--krona-text-muted)', flexShrink: 0 }}
									>
										Time by task
									</Typography>
									{metrics.taskBreakdown.length === 0 ? (
										<Typography
											level="body-sm"
											sx={{ color: 'var(--krona-text-muted)', mt: 1 }}
										>
											No task time yet
										</Typography>
									) : (
										<Box
											sx={{
												mt: 1,
												display: 'flex',
												flexDirection: 'column',
												gap: 0.75,
												flex: 1,
												minHeight: 0,
												overflowY: 'auto',
											}}
										>
											{metrics.taskBreakdown.map((task) => (
												<Box
													key={task.taskId}
													sx={{
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'space-between',
														gap: 1.5,
													}}
												>
													<Typography
														level="body-sm"
														sx={{
															color: 'var(--krona-text)',
															fontWeight: 500,
															overflow: 'hidden',
															textOverflow: 'ellipsis',
															whiteSpace: 'nowrap',
															minWidth: 0,
														}}
													>
														{task.name}
													</Typography>
													<Typography
														level="body-sm"
														sx={{
															color: 'var(--krona-text-muted)',
															flexShrink: 0,
														}}
													>
														{formatDecimalHours(task.hours)}h
													</Typography>
												</Box>
											))}
										</Box>
									)}
								</Sheet>
									</>
								)}
							</Box>
						</Box>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
