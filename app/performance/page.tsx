'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Sheet from '@mui/joy/Sheet';
import Skeleton from '@mui/joy/Skeleton';
import Tooltip from '@mui/joy/Tooltip';
import Button from '@mui/joy/Button';
import NextLink from 'next/link';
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
	kronaPrimaryButtonSx,
} from '@/lib/kronaStyles';
import { KRONA_JOY_PRIMARY } from '@/lib/kronaAccent';
import dayjs from 'dayjs';
import {
	ArrowDown,
	ArrowUp,
	Lightbulb,
	ListTodo,
	Lock,
	Sparkles,
} from 'lucide-react';
import { usePomodoroStats } from '@/components/PomodoroContext';
import { useAiChat } from '@/components/ai/AiChatProvider';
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
	type PerformanceActivityBucket,
	type PerformanceMetrics,
	type PerformancePeriodKey,
	type PomodoroDaySnapshot,
} from '@/lib/performanceData';
import { formatDecimalHours } from '@/lib/taskTime';

const theme = extendTheme({
	colorSchemes: {
		light: {
			palette: {
				primary: KRONA_JOY_PRIMARY,
			},
		},
		dark: {
			palette: {
				primary: KRONA_JOY_PRIMARY,
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

const performanceWidgetPaddingSx = {
	pt: '16px',
	px: { xs: '12px', md: '24px' },
	pb: '24px',
	boxSizing: 'border-box',
} as const;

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

function PerformanceWidgetTitle({
	children,
	endDecorator,
}: {
	children: React.ReactNode;
	endDecorator?: React.ReactNode;
}) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: 1,
				mb: '20px',
				minWidth: 0,
				flexShrink: 0,
			}}
		>
			<Typography
				level="title-md"
				sx={{
					color: 'var(--krona-text)',
					fontFamily: 'Poppins, sans-serif',
					fontSize: '16px',
					fontWeight: 600,
					lineHeight: 1.2,
					minWidth: 0,
				}}
			>
				{children}
			</Typography>
			{endDecorator}
		</Box>
	);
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
				...performanceWidgetPaddingSx,
				flex: 1,
				minHeight: 0,
				height: 360,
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
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				...performanceWidgetPaddingSx,
				height: 190,
				minHeight: 0,
			}}
		>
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
				...performanceWidgetPaddingSx,
				flex: 1,
				minHeight: 0,
				height: 360,
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<PerformanceWidgetTitle>
				Focus time · {periodLabel}
			</PerformanceWidgetTitle>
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

function PerformanceMetricCard({
	label,
	value,
	trend,
}: {
	label: string;
	value: string;
	trend: number | null;
}) {
	return (
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				...performanceWidgetPaddingSx,
				minHeight: 190,
				justifyContent: 'space-between',
			}}
		>
			<PerformanceWidgetTitle>{label}</PerformanceWidgetTitle>
			<Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap' }}>
				<Typography
					component="span"
					sx={{
						...kronaWidgetMetricValueSx,
						fontSize: { xs: 26, md: 32 },
					}}
				>
					{value}
				</Typography>
				<TrendBadge delta={trend} />
			</Box>
		</Sheet>
	);
}

function ActivityOverDay({
	buckets,
	loading,
}: {
	buckets: PerformanceActivityBucket[];
	loading: boolean;
}) {
	const max = Math.max(
		...buckets.map((bucket) => bucket.workHours + bucket.restHours),
		0.25,
	);
	const hasActivity = buckets.some(
		(bucket) => bucket.workHours > 0 || bucket.restHours > 0,
	);

	return (
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				...performanceWidgetPaddingSx,
				minHeight: 260,
			}}
		>
			<PerformanceWidgetTitle>Average activity over the day</PerformanceWidgetTitle>
			{loading ? (
				<Box sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-end', flex: 1 }}>
					{Array.from({ length: 12 }, (_, index) => (
						<Skeleton
							key={index}
							variant="rectangular"
							sx={{
								...kronaSkeletonSx,
								flex: 1,
								height: `${20 + (index % 5) * 12}%`,
								borderRadius: '8px 8px 3px 3px',
							}}
						/>
					))}
				</Box>
			) : !hasActivity ? (
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						textAlign: 'center',
					}}
				>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
						Track work and rest sessions to see your daily rhythm.
					</Typography>
				</Box>
			) : (
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						display: 'flex',
						alignItems: 'flex-end',
						gap: 0.5,
					}}
				>
					{buckets.map((bucket, index) => {
						const total = bucket.workHours + bucket.restHours;
						const height = total > 0 ? Math.max(8, (total / max) * 100) : 3;
						const workPercent = total > 0 ? (bucket.workHours / total) * 100 : 0;
						const restPercent = total > 0 ? (bucket.restHours / total) * 100 : 0;
						return (
							<Box
								key={bucket.label}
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
								<Tooltip
									title={`Worked: ${formatDecimalHours(bucket.workHours)}h · Rested: ${formatDecimalHours(bucket.restHours)}h`}
									placement="top"
								>
									<Box
										sx={{
											width: '100%',
											maxWidth: 24,
											height: `${height}%`,
											minHeight: total > 0 ? 8 : 3,
											display: 'flex',
											flexDirection: 'column',
											justifyContent: 'flex-end',
											borderRadius: '7px',
											overflow: 'hidden',
											bgcolor:
												total > 0
													? 'transparent'
													: 'var(--krona-overlay-hover)',
										}}
									>
										{restPercent > 0 ? (
											<Box
												sx={{
													height: `${restPercent}%`,
													background: REST_BAR_GRADIENT,
												}}
											/>
										) : null}
										{workPercent > 0 ? (
											<Box
												sx={{
													height: `${workPercent}%`,
													background: 'var(--krona-accent-gradient)',
												}}
											/>
										) : null}
									</Box>
								</Tooltip>
								<Typography
									level="body-xs"
									sx={{
										color: 'var(--krona-text-muted)',
										fontSize: 9,
										whiteSpace: 'nowrap',
									}}
								>
									{index % 2 === 0 ? bucket.label : '\u00a0'}
								</Typography>
							</Box>
						);
					})}
				</Box>
			)}
		</Sheet>
	);
}

function performanceTips(metrics: PerformanceMetrics): string[] {
	const tips: string[] = [];
	if (metrics.totalWorkHours <= 0) {
		return [
			'Start a focused work session to establish your baseline.',
			'Select a task before starting the timer to reveal task-level patterns.',
		];
	}
	if (metrics.bestFocusPeriod !== '--') {
		tips.push(`Protect your strongest focus window: ${metrics.bestFocusPeriod}.`);
	}
	if (
		metrics.avgDailyWorkHours > 0 &&
		metrics.avgDailyRestHours < metrics.avgDailyWorkHours * 0.15
	) {
		tips.push('Your rest time is low compared with focus time. Add short recovery breaks.');
	}
	if (metrics.trendWork != null && metrics.trendWork > 10) {
		tips.push('Focus time is rising. Keep the pace sustainable instead of extending every day.');
	} else if (metrics.trendWork != null && metrics.trendWork < -10) {
		tips.push('Focus time dipped. Schedule one protected block at your best time of day.');
	}
	if (metrics.tasksFinished === 0) {
		tips.push('Connect timer sessions to tasks so effort and completed outcomes stay aligned.');
	}
	return tips.slice(0, 3);
}

function PerformanceTips({
	metrics,
	hasAccess,
}: {
	metrics: PerformanceMetrics;
	hasAccess: boolean | null;
}) {
	const unlocked = hasAccess === true;
	const tips = performanceTips(metrics);
	return (
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				...performanceWidgetPaddingSx,
				minHeight: 260,
			}}
		>
			<PerformanceWidgetTitle
				endDecorator={
					unlocked ? (
						<Sparkles size={16} color="var(--krona-text-muted)" aria-hidden />
					) : (
						<Lock size={15} color="var(--krona-text-muted)" aria-hidden />
					)
				}
			>
				Personal tips
			</PerformanceWidgetTitle>
			{unlocked ? (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
					{tips.map((tip) => (
						<Box
							key={tip}
							sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}
						>
							<Lightbulb
								size={15}
								color="var(--krona-text-muted)"
								style={{ marginTop: 2, flexShrink: 0 }}
								aria-hidden
							/>
							<Typography
								level="body-sm"
								sx={{ color: 'var(--krona-text-muted)', lineHeight: 1.45 }}
							>
								{tip}
							</Typography>
						</Box>
					))}
				</Box>
			) : (
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'center',
						alignItems: 'flex-start',
						gap: 1.5,
					}}
				>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
						Unlock personalized guidance based on your focus, rest, and task
						patterns.
					</Typography>
					<Button
						component={NextLink}
						href="/subscribe?feature=performance"
						size="sm"
						sx={{ ...kronaPrimaryButtonSx, minHeight: 32, height: 32, px: 2 }}
					>
						Upgrade
					</Button>
				</Box>
			)}
		</Sheet>
	);
}

function TasksWorkedCard({
	metrics,
	loading,
}: {
	metrics: PerformanceMetrics;
	loading: boolean;
}) {
	return (
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				...performanceWidgetPaddingSx,
				minHeight: 260,
			}}
		>
			<PerformanceWidgetTitle>Tasks worked</PerformanceWidgetTitle>
			{loading || metrics.taskBreakdown === null ? (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
					{Array.from({ length: 5 }, (_, index) => (
						<Skeleton
							key={index}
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
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 1.25,
						textAlign: 'center',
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
						sx={{ color: 'var(--krona-text-muted)', maxWidth: 260 }}
					>
						Select a task before starting the work timer to record its hours
						here.
					</Typography>
				</Box>
			) : (
				<DashboardWidgetScrollArea
					sx={{ ...kronaWidgetListScrollSx, mt: 0, gap: 0.75 }}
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
								sx={{ color: 'var(--krona-text-muted)', flexShrink: 0 }}
							>
								{formatDecimalHours(task.hours)}h
							</Typography>
						</Box>
					))}
				</DashboardWidgetScrollArea>
			)}
		</Sheet>
	);
}

export default function App() {
	const { active: vacationActive } = useVacationMode();
	const { last7Days } = usePomodoroStats();
	const { hasAccess } = useAiChat();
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
						activityByHour: visibleMetrics.activityByHour,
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
					overflow: 'visible',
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
						width: 'auto',
						maxWidth: 'none',
						overflowX: 'clip',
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
								minHeight: 0,
								display: 'flex',
								flexDirection: 'column',
								gap: '24px',
								overflow: 'visible',
							}}
						>
							<VacationModeBanner />
							<Box
								sx={{
									flex: '0 0 auto',
									minHeight: 360,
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
										sm: 'repeat(2, minmax(0, 1fr))',
										lg: 'repeat(3, minmax(0, 1fr))',
									},
									gridAutoRows: 'minmax(190px, auto)',
									gap: '24px',
									flex: '0 0 auto',
									minHeight: 0,
								}}
							>
								{chartLoading || !metrics ? (
									<>
										<Box
											sx={{
												display: 'contents',
											}}
										>
											{Array.from({ length: 6 }, (_, i) => (
												<PerformanceMetricSkeleton key={`metric-skel-${i}`} />
											))}
										</Box>
										<Sheet
											sx={{
												...kronaWidgetCardSx,
												...performanceWidgetPaddingSx,
												minHeight: 260,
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
										<PerformanceMetricSkeleton />
										<PerformanceMetricSkeleton />
									</>
								) : (
									<>
										<Box
											sx={{
												display: 'contents',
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
													<PerformanceMetricCard
														key={card.label}
														label={card.label}
														value={card.value}
														trend={card.trend}
													/>
												),
											)}
										</Box>
										<ActivityOverDay
											buckets={metrics.activityByHour}
											loading={extendedLoading}
										/>
										<PerformanceTips metrics={metrics} hasAccess={hasAccess} />
										<TasksWorkedCard
											metrics={metrics}
											loading={extendedLoading}
										/>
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
