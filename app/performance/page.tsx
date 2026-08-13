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
import { ArrowDown, ArrowUp, ListTodo } from 'lucide-react';
import { usePomodoroStats } from '@/components/PomodoroContext';
import { isVacationModeActive } from '@/lib/vacationMode';
import {
	buildChartDaysFromTotals,
	buildWeekCoreFromPomodoro,
	chartBarCount,
	emptyMetricsForPeriod,
	fetchPerformanceCoreMetrics,
	fetchPerformanceExtendedMetrics,
	invalidatePerformanceCache,
	isPerformanceCacheFresh,
	mergePerformanceMetrics,
	resolvePerformanceUserId,
	snapshotPerformanceCache,
	writePerformanceCache,
	type PerformanceChartDay,
	type PerformanceMetrics,
	type PerformancePeriodKey,
	type PomodoroDaySnapshot,
} from '@/lib/performanceData';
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

type PeriodKey = PerformancePeriodKey;

const PERIOD_TABS: { key: PeriodKey; label: string }[] = [
	{ key: 'week', label: 'Week' },
	{ key: 'month', label: 'Month' },
	{ key: 'quarter', label: 'Quarter' },
	{ key: 'year', label: 'Year' },
];

function periodTabLabel(period: PeriodKey): string {
	return PERIOD_TABS.find((p) => p.key === period)?.label ?? 'Week';
}

function TrendBadge({ delta }: { delta: number | null }) {
	if (delta === null || !Number.isFinite(delta) || delta === 0) return null;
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
				sx={{ ...kronaSkeletonSx, width: '38%', maxWidth: 220, height: 20, mb: 2, borderRadius: 12 }}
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
								borderRadius: '12px',
							}}
						/>
						<Skeleton
							variant="rectangular"
							sx={{ ...kronaSkeletonSx, width: 16, height: 10, borderRadius: 8 }}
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
				sx={{ ...kronaSkeletonSx, width: '62%', height: 14, borderRadius: 10 }}
			/>
			<Skeleton
				variant="rectangular"
				sx={{ ...kronaSkeletonSx, width: '42%', height: 34, mt: 1.25, borderRadius: 12 }}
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
	days: PerformanceChartDay[];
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
												borderRadius: '12px',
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
	const { active: vacationActive } = useVacationMode();
	const { last7Days } = usePomodoroStats();
	const [selectedPeriod, setSelectedPeriod] = React.useState<PeriodKey>('week');
	const [metricsCache, setMetricsCache] = React.useState<
		Partial<Record<PeriodKey, PerformanceMetrics>>
	>({});
	const [loadingPeriods, setLoadingPeriods] = React.useState<Set<PeriodKey>>(
		() => new Set(),
	);
	const [cacheReady, setCacheReady] = React.useState(false);

	const metricsCacheRef = React.useRef(metricsCache);
	const selectedPeriodRef = React.useRef(selectedPeriod);
	const userIdRef = React.useRef<string | null>(null);
	const loadIdRef = React.useRef<Partial<Record<PeriodKey, number>>>({});
	const inFlightRef = React.useRef<Partial<Record<PeriodKey, boolean>>>({});
	const pendingForceReloadRef = React.useRef<Partial<Record<PeriodKey, boolean>>>(
		{},
	);
	const last7DaysRef = React.useRef<PomodoroDaySnapshot[]>([]);
	const vacationActiveRef = React.useRef(vacationActive);

	React.useLayoutEffect(() => {
		metricsCacheRef.current = metricsCache;
		selectedPeriodRef.current = selectedPeriod;
		vacationActiveRef.current = vacationActive;
		last7DaysRef.current = last7Days.map((day) => ({
			key: day.key,
			work: day.work,
			rest: day.rest,
		}));
	}, [metricsCache, selectedPeriod, last7Days, vacationActive]);

	const isPeriodCacheFresh = React.useCallback((period: PeriodKey) => {
		return isPerformanceCacheFresh(period, userIdRef.current);
	}, []);

	const persistPeriodMetrics = React.useCallback(
		(period: PeriodKey, metrics: PerformanceMetrics, userId?: string | null) => {
			if (metrics.extendedReady && userId) {
				writePerformanceCache(period, metrics, userId);
			}
			setMetricsCache((prev) => ({
				...prev,
				[period]: metrics,
			}));
		},
		[],
	);

	const periods = PERIOD_TABS;

	const paintWeekFromPomodoro = React.useCallback((period: PeriodKey) => {
		if (period !== 'week' || last7DaysRef.current.length !== 7) return false;
		const instant = buildWeekCoreFromPomodoro(last7DaysRef.current);
		if (!instant) return false;
		setMetricsCache((prev) => ({
			...prev,
			week: {
				...instant,
				trendWork: null,
				trendRest: null,
				trendAvgDaily: null,
				taskBreakdown: null,
				extendedReady: false,
			},
		}));
		return true;
	}, []);

	const loadPeriod = React.useCallback(
		async (
			period: PeriodKey,
			options?: { force?: boolean; background?: boolean },
		) => {
			const background = options?.background === true;
			if (!options?.force && isPeriodCacheFresh(period)) return;
			if (inFlightRef.current[period]) {
				if (options?.force) {
					pendingForceReloadRef.current[period] = true;
				}
				return;
			}

			if (isVacationModeActive() || vacationActiveRef.current) {
				const empty = emptyMetricsForPeriod(period);
				persistPeriodMetrics(period, empty);
				return;
			}

			inFlightRef.current[period] = true;
			const loadId = (loadIdRef.current[period] ?? 0) + 1;
			loadIdRef.current[period] = loadId;

			const hasVisibleData = Boolean(metricsCacheRef.current[period]);
			const paintedInstant =
				!options?.force && !background && paintWeekFromPomodoro(period);
			if (!paintedInstant && !background && !hasVisibleData) {
				setLoadingPeriods((prev) => {
					const next = new Set(prev);
					next.add(period);
					return next;
				});
			}

			try {
				const userId = await resolvePerformanceUserId();
				if (!userId) {
					if (loadId !== loadIdRef.current[period]) return;
					persistPeriodMetrics(period, emptyMetricsForPeriod(period));
					return;
				}

				const core = await fetchPerformanceCoreMetrics(period, {
					userId,
					pomodoroLast7Days:
						period === 'week' ? last7DaysRef.current : undefined,
				});
				if (loadId !== loadIdRef.current[period]) return;

				// Refresh core values without blanking extended widgets that have
				// already loaded. Their previous values stay visible until the new
				// extended query completes.
				const visibleMetrics = metricsCacheRef.current[period];
				if (visibleMetrics?.extendedReady) {
					const coreWithVisibleExtended = mergePerformanceMetrics(core, {
						tasksFinished: visibleMetrics.tasksFinished,
						bestFocusPeriod: visibleMetrics.bestFocusPeriod,
						taskBreakdown: visibleMetrics.taskBreakdown,
						extendedReady: true,
					});
					setMetricsCache((prev) => ({
						...prev,
						[period]: coreWithVisibleExtended,
					}));
				} else {
					// First load: show core cards while deferred metrics are fetched.
					persistPeriodMetrics(
						period,
						{ ...core, extendedReady: false, taskBreakdown: null },
						userId,
					);
				}
				setLoadingPeriods((prev) => {
					const next = new Set(prev);
					next.delete(period);
					return next;
				});

				const extended = await fetchPerformanceExtendedMetrics(period, userId);
				if (loadId !== loadIdRef.current[period]) return;

				persistPeriodMetrics(
					period,
					mergePerformanceMetrics(core, extended),
					userId,
				);
			} catch (error) {
				console.warn('[performance] loadPeriod failed:', period, error);
				if (loadId !== loadIdRef.current[period]) return;
				if (!background || !metricsCacheRef.current[period]) {
					persistPeriodMetrics(period, emptyMetricsForPeriod(period));
				}
			} finally {
				inFlightRef.current[period] = false;
				setLoadingPeriods((prev) => {
					const next = new Set(prev);
					next.delete(period);
					return next;
				});
				if (pendingForceReloadRef.current[period]) {
					pendingForceReloadRef.current[period] = false;
					void loadPeriod(period, { force: true, background: true });
				}
			}
		},
		[isPeriodCacheFresh, paintWeekFromPomodoro, persistPeriodMetrics],
	);

	React.useEffect(() => {
		let cancelled = false;
		void (async () => {
			const userId = await resolvePerformanceUserId();
			if (cancelled) return;
			userIdRef.current = userId;
			const snapshot = snapshotPerformanceCache(userId);
			if (Object.keys(snapshot).length > 0) {
				setMetricsCache(snapshot);
			}
			setCacheReady(true);
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	React.useEffect(() => {
		if (!cacheReady) return;
		void loadPeriod('week');
	}, [cacheReady, loadPeriod]);

	React.useEffect(() => {
		if (!cacheReady || selectedPeriod === 'week') return;
		void loadPeriod(selectedPeriod);
	}, [cacheReady, selectedPeriod, loadPeriod]);

	React.useEffect(() => {
		const refreshSelectedPeriod = () => {
			const period = selectedPeriodRef.current;
			invalidatePerformanceCache(period);
			void loadPeriod(period, { force: true, background: true });
		};

		window.addEventListener('krona:sessions-updated', refreshSelectedPeriod);
		window.addEventListener('krona:tasks-updated', refreshSelectedPeriod);
		return () => {
			window.removeEventListener('krona:sessions-updated', refreshSelectedPeriod);
			window.removeEventListener('krona:tasks-updated', refreshSelectedPeriod);
		};
	}, [isPeriodCacheFresh, loadPeriod]);

	const metrics = metricsCache[selectedPeriod] ?? null;
	const chartLoading = loadingPeriods.has(selectedPeriod) && metrics === null;
	const extendedLoading = metrics !== null && !metrics.extendedReady;
	const chartDays =
		metrics?.chartDays ??
		buildChartDaysFromTotals(selectedPeriod, new Map(), dayjs());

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
							px: { xs: 0, md: 0 },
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
								{chartLoading ? (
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
										md: 'minmax(0, 2fr) minmax(0, 1fr)',
									},
									gridTemplateRows: {
										md: 'minmax(0, 1fr)',
									},
									gridAutoRows: { xs: 'auto' },
									gap: 2,
									flex: { xs: '0 0 auto', md: '1 1 0' },
									minHeight: { xs: 'auto', md: 0 },
								}}
							>
								{chartLoading || !metrics ? (
									<>
										<Box
											sx={{
												display: 'grid',
												gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
												gridTemplateRows: { md: 'repeat(3, minmax(0, 1fr))' },
												gap: 2,
												minHeight: 0,
											}}
										>
											{Array.from({ length: 6 }, (_, i) => (
												<PerformanceMetricSkeleton key={`metric-skel-${i}`} />
											))}
										</Box>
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
													borderRadius: 10,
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
															borderRadius: 10,
														}}
													/>
												))}
											</Box>
										</Sheet>
									</>
								) : (
									<>
										<Box
											sx={{
												display: 'grid',
												gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
												gridTemplateRows: { md: 'repeat(3, minmax(0, 1fr))' },
												gap: 2,
												minHeight: 0,
											}}
										>
											{[
												{
													label: 'Time worked',
													value: `${formatDecimalHours(metrics.totalWorkHours)}h`,
													trend: metrics.trendWork,
													loading: false,
												},
												{
													label: 'Time rested',
													value: `${formatDecimalHours(metrics.totalRestHours)}h`,
													trend: metrics.trendRest,
													loading: false,
												},
												{
													label: 'Tasks finished',
													value: String(metrics.tasksFinished),
													trend: null,
													loading: extendedLoading,
												},
												{
													label: 'Average daily work hours',
													value: `${formatDecimalHours(metrics.avgDailyWorkHours)}h`,
													trend: metrics.trendAvgDaily,
													loading: false,
												},
												{
													label: 'Average daily rest hours',
													value: `${formatDecimalHours(metrics.avgDailyRestHours)}h`,
													trend: metrics.trendAvgDailyRest,
													loading: false,
												},
												{
													label: 'Best focus time',
													value: metrics.bestFocusPeriod,
													trend: null,
													loading: extendedLoading,
												},
											].map((card) =>
												card.loading ? (
													<PerformanceMetricSkeleton key={card.label} />
												) : (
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
															justifyContent: {
																xs: 'space-between',
																md: 'center',
															},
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
																justifyContent: {
																	xs: 'flex-end',
																	md: 'flex-start',
																},
															}}
														>
															<Typography
																component="span"
																sx={{
																	...kronaWidgetMetricValueSx,
																	fontSize: { xs: 18, sm: 24, md: 30 },
																}}
															>
																{card.value}
															</Typography>
															<TrendBadge delta={card.trend} />
														</Box>
													</Sheet>
												),
											)}
										</Box>
										<Sheet
											sx={{
												...kronaWidgetCardSx,
												p: { xs: 1.75, md: 2.5 },
												height: { xs: 280, md: '100%' },
												minHeight: { xs: 280, md: 0 },
												display: 'flex',
												flexDirection: 'column',
											}}
										>
											<Typography
												level="body-sm"
												sx={{ color: 'var(--krona-text-muted)', flexShrink: 0 }}
											>
												Tasks worked
											</Typography>
											{extendedLoading || metrics.taskBreakdown === null ? (
												<Box
													sx={{
														mt: 1,
														display: 'flex',
														flexDirection: 'column',
														gap: 1,
													}}
												>
													{Array.from({ length: 6 }, (_, i) => (
														<Skeleton
															key={i}
															variant="rectangular"
															sx={{
																...kronaSkeletonSx,
																width: '100%',
																height: 14,
																borderRadius: 10,
															}}
														/>
													))}
												</Box>
											) : metrics.taskBreakdown.length === 0 ? (
												<Box
													sx={{
														flex: 1,
														minHeight: 0,
														display: 'flex',
														flexDirection: 'column',
														alignItems: 'center',
														justifyContent: 'center',
														gap: 1.25,
														textAlign: 'center',
														px: 2,
													}}
												>
													<ListTodo
														size={32}
														strokeWidth={1.6}
														color="var(--krona-text-muted)"
														aria-hidden
													/>
													<Typography
														level="body-sm"
														sx={{
															color: 'var(--krona-text-muted)',
															maxWidth: 260,
														}}
													>
														Select a task before starting the work timer to
														record its hours here.
													</Typography>
												</Box>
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
