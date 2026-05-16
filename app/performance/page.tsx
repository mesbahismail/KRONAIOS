'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Chip from '@mui/joy/Chip';
import Sheet from '@mui/joy/Sheet';
import IconButton from '@mui/joy/IconButton';
import ToggleButtonGroup from '@mui/joy/ToggleButtonGroup';
import Tabs from '@mui/joy/Tabs';
import TabList from '@mui/joy/TabList';
import Tab from '@mui/joy/Tab';
import TabPanel from '@mui/joy/TabPanel';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { usePomodoroStats } from '@/components/PomodoroContext';
import { kronaTabBarSx, kronaWidgetCardSx } from '@/lib/kronaStyles';
import dayjs from 'dayjs';
import { supabase } from '@/lib/supabaseClient';
import type { LucideIcon } from 'lucide-react';
import {
	Zap,
	Coffee,
	Brain,
	CheckCircle2,
	Trophy,
	Clock,
	Dumbbell,
} from 'lucide-react';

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

function UpArrow() {
	return (
								<Box
									sx={{
				width: 50,
				height: 50,
				overflow: 'hidden',
				position: 'relative',
				transform: 'rotate(45deg)',
			}}
		>
			<Box
				sx={{
					position: 'absolute',
					inset: '13.54% 26.04%',
				}}
			></Box>
		</Box>
	);
}

interface StatCardProps {
	icon: LucideIcon;
	label: string;
	value: string;
	showUpArrow?: boolean;
	borderRight?: boolean;
	borderBottom?: boolean;
}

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

function StatCard({
	icon: Icon,
	label,
	value,
	showUpArrow = false,
	borderRight = false,
	borderBottom = false,
}: StatCardProps) {
	return (
		<Box
			sx={{
				p: 4,
				height: '182.75px',
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'space-between',
				position: 'relative',
				borderRight: {
					xs: 'none',
					md: borderRight ? '1px solid rgba(255, 255, 255, 0.24)' : 'none',
				},
				borderBottom: {
					xs: 'none',
					md: borderBottom ? '1px solid rgba(255, 255, 255, 0.24)' : 'none',
				},
			}}
		>
			<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
				<Icon size={26} color="var(--krona-text)" aria-hidden />
				<Typography
					level="body-md"
					sx={{
						color: '#ffffff',
						fontSize: '20px',
						fontWeight: 500,
					}}
				>
					{label}
				</Typography>
			</Box>

			<Box
				sx={{
					display: 'flex',
					gap: 0,
					alignItems: 'center',
					justifyContent: 'flex-end',
					width: '100%',
				}}
			>
				<Typography
					level="h1"
					sx={{
						color: '#ffffff',
						fontSize: '44px',
						fontWeight: 600,
						textAlign: 'center',
						whiteSpace: 'pre',
					}}
				>
					{value}
				</Typography>
				{showUpArrow && (
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<UpArrow />
					</Box>
				)}
			</Box>
		</Box>
	);
}

function PomodoroPerformanceStats() {
	const { sessions } = usePomodoroStats();

	// Group by date
	const grouped: Record<string, number> = sessions.reduce(
		(
			acc: Record<string, number>,
			session: {
				timestamp: string | number | Date | dayjs.Dayjs | null | undefined;
				duration: number;
			},
		) => {
			const day = dayjs(session.timestamp).format('YYYY-MM-DD');
			acc[day] = (acc[day] || 0) + Math.round(session.duration / 60); // convert to minutes
			return acc;
		},
		{},
	);

	const daysWorked = Object.keys(grouped).length;
	const totalMinutes = Object.values(grouped).reduce((a, b) => a + b, 0);

	const averageDailyWork =
		daysWorked === 0 ? 0 : Math.round(totalMinutes / daysWorked);

	return (
		<Sheet
			sx={{
				mt: 4,
				mb: 4,
				p: 3,
				borderRadius: 'md',
				bgcolor: 'background.level1',
				maxWidth: 600,
				mx: 'auto',
			}}
		>
			<Typography level="h3" sx={{ mb: 1 }}>
				Pomodoro Performance
			</Typography>
			<Typography level="body-lg" sx={{ mb: 2 }}>
				Average Daily Work: <b>{averageDailyWork} minutes/day</b>
			</Typography>
			<Typography level="body-md" sx={{ mb: 1 }}>
				<b>Daily Totals:</b>
			</Typography>
			{Object.entries(grouped).length === 0 ? (
				<Typography level="body-md">No pomodoro sessions yet.</Typography>
			) : (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
					{Object.entries(grouped)
						.sort(([a], [b]) => (a < b ? 1 : -1))
						.map(([day, minutes]) => (
							<Typography key={day} level="body-md">
								{day}: {minutes} min
							</Typography>
						))}
				</Box>
			)}
		</Sheet>
	);
}

function WorkHoursChart({
	days,
}: {
	days: Array<{ label: string; workHours: number }>;
}) {
	const max = Math.max(...days.map((d) => d.workHours), 0.25);
	return (
		<Box sx={{ ...kronaWidgetCardSx, mt: 3, p: 3, height: 'auto' }}>
			<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 2 }}>
				Focus time (timer · last 7 days)
			</Typography>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'flex-end',
					gap: 1,
					height: 140,
				}}
			>
				{days.map((d) => (
					<Box
						key={d.label}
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
	const [selectedPeriod, setSelectedPeriod] = React.useState<
		'week' | 'month' | 'quarter' | 'year'
	>('week');
	const { last7Days, todayTotal, sessions } = usePomodoroStats();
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
	});

	const chartDays = React.useMemo(() => {
		const arr = Array.isArray(last7Days) ? [...last7Days].reverse() : [];
		return arr.map((d) => ({
			label: dayjs(d.date).format('ddd'),
			workHours: Number((d.work / 3600).toFixed(2)),
		}));
	}, [last7Days]);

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

						{/* Stats Grid */}
						<Box
							sx={{
								width: '100%',
								display: 'grid',
								gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
								gridTemplateRows: 'repeat(4, auto)',
							}}
						>
							<StatCard
								icon={Zap}
								label="Average daily working time"
								value={`${metrics.avgDailyWorkHours.toFixed(2)} Hrs`}
								showUpArrow
								borderRight
								borderBottom
							/>
							<StatCard
								icon={Coffee}
								label="Average daily resting time"
								value={`${metrics.avgDailyRestHours.toFixed(2)} Hrs`}
								showUpArrow
								borderBottom
							/>
							<StatCard
								icon={Brain}
								label="Best focus period"
								value={metrics.bestFocusPeriod}
								borderRight
								borderBottom
							/>
							<StatCard
								icon={CheckCircle2}
								label="Tasks finished"
								value={String(metrics.tasksFinished)}
								showUpArrow
								borderBottom
							/>
							<StatCard
								icon={Trophy}
								label="Projects finished"
								value={String(metrics.projectsFinished)}
								showUpArrow
								borderRight
								borderBottom
							/>
							<StatCard
								icon={Clock}
								label="Task delivery average time"
								value={`${metrics.taskDeliveryAvgHours.toFixed(2)} Hrs`}
								showUpArrow
								borderBottom
							/>
							<StatCard
								icon={Clock}
								label="Project delivery average time"
								value={`${metrics.projectDeliveryAvgHours.toFixed(2)} Hrs`}
								showUpArrow
								borderRight
							/>
							<StatCard
								icon={Dumbbell}
								label="Productivity score"
								value={metrics.productivityScore}
							/>
						</Box>

						<WorkHoursChart days={chartDays} />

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

						<Sheet sx={{ ...kronaWidgetCardSx, mt: 3, p: 3, height: 'auto' }}>
							<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 1 }}>
								Projects & tasks
							</Typography>
							<Typography level="body-md" sx={{ color: 'var(--krona-text-muted)' }}>
								{metrics.activeProjects} active projects · {metrics.tasksFinished}{' '}
								tasks completed in period · avg delivery{' '}
								{metrics.taskDeliveryAvgHours.toFixed(1)} hrs per task
							</Typography>
							<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mt: 1 }}>
								{Array.isArray(sessions) ? sessions.length : 0} recent sessions in
								local tracker (synced with Supabase on focus)
							</Typography>
						</Sheet>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
