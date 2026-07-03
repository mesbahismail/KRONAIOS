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
import DashboardWidgetScrollArea from '@/components/dashboard/DashboardWidgetScrollArea';
import { useVacationMode } from '@/components/VacationModeContext';
import {
	kronaSkeletonSx,
	kronaTabBarSx,
	kronaTabButtonSx,
	kronaWidgetCardSx,
	kronaWidgetListScrollSx,
	kronaWidgetMetricValueSx,
} from '@/lib/kronaStyles';
import dayjs from 'dayjs';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { countTasksFinishedInRange } from '@/lib/performanceMetrics';
import {
	applyInProgressWorkToDayTotals,
	buildSessionDayTotals,
	buildTopTasksFromSessionRows,
	dailyWorkRowsFromSessionTotals,
	fetchMergedSessionsInRange,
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
					500: '#495DFD',
					600: '#495DFD',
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

const PERIOD_TABS: { key: PeriodKey; label: string }[] = [
	{ key: 'week', label: 'Week' },
	{ key: 'month', label: 'Month' },
	{ key: 'quarter', label: 'Quarter' },
	{ key: 'year', label: 'Year' },
];

function periodTabLabel(period: PeriodKey): string {
	return PERIOD_TABS.find((p) => p.key === period)?.label ?? 'Week';
}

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

function filterDayTotalsToPeriod(
	byDate: Map<string, SessionDayTotals>,
	start: dayjs.Dayjs,
	end: dayjs.Dayjs,
): Map<string, SessionDayTotals> {
	const filtered = new Map<string, SessionDayTotals>();
	for (const [key, totals] of byDate) {
		const day = dayjs(key);
		if (day.isBefore(start, 'day') || day.isAfter(end, 'day')) continue;
		filtered.set(key, totals);
	}
	return filtered;
}

function previousPeriodBounds(
	currentStart: dayjs.Dayjs,
	currentEnd: dayjs.Dayjs,
): { start: dayjs.Dayjs; end: dayjs.Dayjs } {
	const durationMs = currentEnd.valueOf() - currentStart.valueOf();
	return {
		start: dayjs(currentStart.valueOf() - durationMs),
		end: currentStart,
	};
}

function sessionRowsInRange(
	rows: SessionRow[],
	rangeStartMs: number,
	rangeEndMs: number,
): SessionRow[] {
	return rows.filter((row) => {
		const completed = sessionCompletedAt(row).getTime();
		return completed >= rangeStartMs && completed < rangeEndMs;
	});
}

function sumWorkRestSeconds(rows: SessionRow[]) {
	let workSeconds = 0;
	let restSeconds = 0;
	for (const row of rows) {
		const duration = Number(row.duration_seconds || 0);
		if (row.session_kind === 'work') workSeconds += duration;
		else restSeconds += duration;
	}
	return { workSeconds, restSeconds };
}

/** % change vs the prior period of equal length (e.g. last week vs week before). */
function pctDeltaVsPrevious(current: number, previous: number): number {
	if (previous > 0) return ((current - previous) / previous) * 100;
	if (current > 0) return 100;
	return 0;
}

function periodStart(now: dayjs.Dayjs, period: PeriodKey): dayjs.Dayjs {
	if (period === 'month') return now.subtract(1, 'month');
	if (period === 'quarter') return now.subtract(3, 'month');
	if (period === 'year') return now.subtract(1, 'year');
	return now.subtract(7, 'day');
}

function chartBarCount(period: PeriodKey): number {
	if (period === 'week') return 7;
	if (period === 'month') return 30;
	if (period === 'quarter') return 15;
	return 12;
}

async function fetchMetricsForPeriod(
	period: PeriodKey,
	options: {
		vacationActive: boolean;
	},
): Promise<PerformanceMetrics> {
	if (options.vacationActive) {
		return emptyMetricsForPeriod(period);
	}

	const { data: userRes } = await supabase.auth.getUser();
	if (!userRes.user) {
		return emptyMetricsForPeriod(period);
	}

	const now = dayjs();
	const start = periodStart(now, period);
	const startMs = start.valueOf();
	const prevBounds = previousPeriodBounds(start, now);
	const fetchStartIso = prevBounds.start.toISOString();
	const userId = userRes.user.id;

	const [allSessionRows, taskRes] = await Promise.all([
		fetchMergedSessionsInRange(userId, fetchStartIso, { awaitBackfill: false }),
		supabase
			.from('tasks')
			.select('status, time_assigned_minutes, total_time_worked_minutes, updated_at')
			.eq('user_id', userId)
			.gte('updated_at', fetchStartIso),
	]);

	const sessionRows = sessionRowsInRange(
		allSessionRows,
		startMs,
		now.valueOf() + 1,
	);
	const previousSessionRows = sessionRowsInRange(
		allSessionRows,
		prevBounds.start.valueOf(),
		startMs,
	);

	const sessionByDate = buildSessionDayTotals(sessionRows);
	const byDate = filterDayTotalsToPeriod(sessionByDate, start, now);
	applyInProgressWorkToDayTotals(byDate);

	const previousEnd = start.subtract(1, 'millisecond');
	const prevByDate = filterDayTotalsToPeriod(
		buildSessionDayTotals(previousSessionRows),
		prevBounds.start,
		previousEnd,
	);
	const prevDailyRows = dailyWorkRowsFromSessionTotals(userId, prevByDate);
	const { workSeconds: prevWorkSeconds, restSeconds: prevRestSeconds } =
		sumWorkRestSeconds(previousSessionRows);

	const tasksFinished = countTasksFinishedInRange(taskRes.data ?? [], startMs);
	const topTasks = await buildTopTasksFromSessionRows(userId, sessionRows, 15);

	const dailyRows = dailyWorkRowsFromSessionTotals(userId, byDate);
	const effectiveWorkRows = dailyRows.map((r) => ({
		work_date: r.work_date,
		hours_worked_daily: r.hours_worked_daily,
		hours_rested_daily: r.hours_rested_daily,
	}));

	const avg = (arr: number[]) =>
		arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
	const avgDailyWorkHours = avg(
		effectiveWorkRows.map((r) => Number(r.hours_worked_daily || 0)),
	);
	const prevAvgDailyWorkHours = avg(
		prevDailyRows.map((r) => Number(r.hours_worked_daily || 0)),
	);

	const focusBuckets = Array.from({ length: 24 }, () => 0);
	sessionRows.forEach((row) => {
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
	const chartDays = buildChartDays(period, byDate, now);
	const taskBreakdown = topTasks.map((entry) => ({
		taskId: entry.taskId,
		name: entry.name,
		hours: Number(formatDecimalHours(entry.seconds / 3600)),
	}));

	return {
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
		trendWork: pctDeltaVsPrevious(totalWorkSeconds, prevWorkSeconds),
		trendRest: pctDeltaVsPrevious(totalRestSeconds, prevRestSeconds),
		trendAvgDaily: pctDeltaVsPrevious(avgDailyWorkHours, prevAvgDailyWorkHours),
		chartDays,
		taskBreakdown,
	};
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
	return (
		<Box
			sx={{
				...kronaWidgetCardSx,
				p: 3,
				flex: 1,
				minHeight: 0,
				height: '100%',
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
					flex: 1,
					minHeight: 0,
				}}
			>
				{Array.from({ length: barCount }, (_, i) => (
					<Box
						key={i}
						sx={{
							flex: 1,
							minWidth: 0,
							height: '100%',
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'flex-end',
							gap: 0.75,
						}}
					>
						<Skeleton
							variant="rectangular"
							sx={{
								...kronaSkeletonSx,
								width: '100%',
								maxWidth: 48,
								height: `${24 + (i % 5) * 12}%`,
								maxHeight: '88%',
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
		<Sheet sx={{ ...kronaWidgetCardSx, p: 2.5, height: '100%', minHeight: 0 }}>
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
	const max = Math.max(...days.map((d) => d.workHours + d.restHours), 0.25);
	return (
		<Box
			sx={{
				...kronaWidgetCardSx,
				p: 3,
				flex: 1,
				minHeight: 0,
				height: '100%',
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
					flex: 1,
					minHeight: 0,
					overflowX: scrollable ? 'auto' : 'visible',
					pb: scrollable ? 0.5 : 0,
				}}
			>
				{days.map((d, i) => {
					const totalHours = d.workHours + d.restHours;
					const totalBarPercent =
						totalHours > 0 ? Math.max(8, (totalHours / max) * 100) : 4;
					const workHeight =
						totalHours > 0
							? Math.max(d.workHours > 0 ? 3 : 0, (d.workHours / totalHours) * 100)
							: 0;
					const restHeight =
						totalHours > 0
							? Math.max(d.restHours > 0 ? 3 : 0, (d.restHours / totalHours) * 100)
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
								height: '100%',
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'flex-end',
								gap: 0.75,
							}}
						>
							<Tooltip title={tooltipTitle} placement="top" variant="soft">
								<Box
									className="perf-bar-column"
									sx={{
										width: '100%',
										maxWidth: 48,
										height: `${totalBarPercent}%`,
										maxHeight: 'calc(100% - 28px)',
										minHeight: totalHours > 0 ? 8 : 4,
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
												height: `${restHeight}%`,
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
												height: `${workHeight}%`,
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
	const [selectedPeriod, setSelectedPeriod] = React.useState<PeriodKey>('week');
	const [metricsCache, setMetricsCache] = React.useState<
		Partial<Record<PeriodKey, PerformanceMetrics>>
	>({});
	const [loadingPeriods, setLoadingPeriods] = React.useState<Set<PeriodKey>>(
		() => new Set(),
	);

	const metricsCacheRef = React.useRef(metricsCache);
	const loadIdRef = React.useRef<Partial<Record<PeriodKey, number>>>({});
	const inFlightRef = React.useRef<Partial<Record<PeriodKey, boolean>>>({});
	const vacationActiveRef = React.useRef(vacationActive);

	React.useLayoutEffect(() => {
		metricsCacheRef.current = metricsCache;
		vacationActiveRef.current = vacationActive;
	}, [metricsCache, vacationActive]);

	const periods = PERIOD_TABS;

	const loadPeriod = React.useCallback(
		async (period: PeriodKey) => {
			if (vacationLoading) return;
			if (metricsCacheRef.current[period]) return;
			if (inFlightRef.current[period]) return;

			inFlightRef.current[period] = true;
			const loadId = (loadIdRef.current[period] ?? 0) + 1;
			loadIdRef.current[period] = loadId;

			setLoadingPeriods((prev) => {
				const next = new Set(prev);
				next.add(period);
				return next;
			});

			try {
				const result = await fetchMetricsForPeriod(period, {
					vacationActive: vacationActiveRef.current,
				});
				if (loadId !== loadIdRef.current[period]) return;
				setMetricsCache((prev) => ({ ...prev, [period]: result }));
			} catch (error) {
				console.warn('[performance] loadPeriod failed:', period, error);
				if (loadId !== loadIdRef.current[period]) return;
				setMetricsCache((prev) => ({
					...prev,
					[period]: emptyMetricsForPeriod(period),
				}));
			} finally {
				inFlightRef.current[period] = false;
				setLoadingPeriods((prev) => {
					const next = new Set(prev);
					next.delete(period);
					return next;
				});
			}
		},
		[vacationLoading],
	);

	React.useEffect(() => {
		if (vacationLoading) return;
		void loadPeriod('week');
	}, [vacationLoading, loadPeriod]);

	React.useEffect(() => {
		if (vacationLoading) return;
		if (selectedPeriod === 'week') return;
		void loadPeriod(selectedPeriod);
	}, [selectedPeriod, vacationLoading, loadPeriod]);

	const metrics = metricsCache[selectedPeriod] ?? null;
	const periodLoading = loadingPeriods.has(selectedPeriod);
	const showSkeleton =
		vacationLoading || (periodLoading && metrics === null);
	const chartDays =
		metrics?.chartDays ??
		buildChartDays(selectedPeriod, new Map(), dayjs());

	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					bgcolor: 'background.body',
					position: 'relative',
					overflow: { xs: 'auto', md: 'hidden' },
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
							minHeight: { xs: 'auto', md: 0 },
							height: {
								xs: 'auto',
								md: 'calc(100vh - var(--krona-top-height, 60px) - var(--krona-top-gap, 24px))',
							},
							px: { xs: 2, md: 0 },
							pt: { xs: 2, md: 0 },
							pb: {
								xs: 'calc(var(--krona-mobile-tab-height, 81px) + env(safe-area-inset-bottom, 0px) + 16px)',
								md: 2,
							},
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
								minHeight: { xs: 'auto', md: 0 },
								display: 'flex',
								flexDirection: 'column',
								gap: 2,
								overflow: { xs: 'visible', md: 'hidden' },
							}}
						>
							<VacationModeBanner />
							<Box
								sx={{
									flex: { xs: '0 0 auto', md: '1 1 0' },
									minHeight: { xs: 280, md: 0 },
									display: 'flex',
									flexDirection: 'column',
								}}
							>
								{showSkeleton ? (
									<PerformanceChartSkeleton
										barCount={chartBarCount(selectedPeriod)}
									/>
								) : (
									<WorkHoursChart
										days={chartDays}
										periodLabel={periodTabLabel(selectedPeriod)}
										scrollable={selectedPeriod === 'quarter'}
									/>
								)}
							</Box>

							<Box
								sx={{
									display: 'grid',
									gridTemplateColumns: {
										xs: '1fr',
										sm: 'repeat(2, 1fr)',
										lg: 'repeat(3, 1fr)',
									},
									gridTemplateRows: {
										lg: 'repeat(2, 1fr)',
									},
									gridAutoRows: { xs: 'auto', lg: '1fr' },
									gap: 2,
									flex: { xs: '0 0 auto', md: '1 1 0' },
									minHeight: { xs: 'auto', md: 0 },
								}}
							>
								{showSkeleton || !metrics ? (
									<>
										{Array.from({ length: 5 }, (_, i) => (
											<PerformanceMetricSkeleton key={`metric-skel-${i}`} />
										))}
										<Sheet
											sx={{
												...kronaWidgetCardSx,
												p: 2.5,
												height: '100%',
												minHeight: 0,
												display: 'flex',
												flexDirection: 'column',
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
										sx={{
											...kronaWidgetCardSx,
											p: { xs: 1.75, md: 2.5 },
											height: { xs: 'auto', md: '100%' },
											minHeight: { xs: 'auto', md: 0 },
											display: 'flex',
											flexDirection: { xs: 'row', md: 'column' },
											alignItems: { xs: 'center', md: 'stretch' },
											justifyContent: { xs: 'space-between', md: 'flex-start' },
											gap: { xs: 1.5, md: 0 },
										}}
									>
										<Typography
											level="body-sm"
											sx={{
												color: 'var(--krona-text-muted)',
												flex: { xs: '1 1 auto', md: '0 0 auto' },
												minWidth: 0,
											}}
										>
											{card.label}
										</Typography>
										<Box
											sx={{
												display: 'flex',
												alignItems: 'baseline',
												mt: { xs: 0, md: 0.75 },
												flexWrap: 'wrap',
												flexShrink: 0,
												justifyContent: { xs: 'flex-end', md: 'flex-start' },
											}}
										>
											<Typography
												component="span"
												sx={{
													...kronaWidgetMetricValueSx,
													fontSize: { xs: 22, sm: 28, md: 34 },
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
										p: { xs: 1.75, md: 2.5 },
										height: { xs: 'auto', md: '100%' },
										minHeight: { xs: 'auto', md: 0 },
										display: 'flex',
										flexDirection: 'column',
									}}
								>
									<Typography
										level="body-sm"
										sx={{ color: 'var(--krona-text-muted)', flexShrink: 0 }}
									>
										Top tasks
									</Typography>
									{metrics.taskBreakdown.length === 0 ? (
										<Typography
											level="body-sm"
											sx={{ color: 'var(--krona-text-muted)', mt: 1 }}
										>
											No task time yet
										</Typography>
									) : (
										<DashboardWidgetScrollArea
											sx={{ ...kronaWidgetListScrollSx, mt: 1, gap: 0.75 }}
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
										</DashboardWidgetScrollArea>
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
