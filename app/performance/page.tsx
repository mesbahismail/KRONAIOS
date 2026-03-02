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
import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { Sun, MoonIcon, Lightbulb } from 'lucide-react';
import { usePomodoro } from '@/components/PomodoroContext';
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
	emoji: string;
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
	emoji,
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
				<Typography level="h3" sx={{ fontSize: '26px', lineHeight: '30px' }}>
					{emoji}
				</Typography>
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
	const { sessions } = usePomodoro();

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

function GraphPlaceholder() {
	return (
		<Sheet
			sx={{
				mt: 4,
				mb: 4,
				p: 6,
				borderRadius: 'md',
				bgcolor: 'background.level1',
				maxWidth: 600,
				mx: 'auto',
				textAlign: 'center',
				color: 'text.secondary',
				fontSize: 22,
				fontWeight: 500,
				letterSpacing: 0.5,
			}}
		>
			<span role="img" aria-label="chart" style={{ fontSize: 32 }}>
				📈
			</span>
			&nbsp;Graph coming soon!
		</Sheet>
	);
}

export default function App() {
	const [selectedPeriod, setSelectedPeriod] = React.useState<
		'week' | 'month' | 'quarter' | 'year'
	>('week');
	const [metrics, setMetrics] = React.useState({
		avgDailyWorkHours: 0,
		avgDailyRestHours: 0,
		bestFocusPeriod: '--',
		tasksFinished: 0,
		projectsFinished: 0,
		taskDeliveryAvgHours: 0,
		projectDeliveryAvgHours: 0,
		productivityScore: 'N/A',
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

	// Load and compute KPI metrics from Supabase data
	React.useEffect(() => {
		(async () => {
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

				setMetrics({
					avgDailyWorkHours,
					avgDailyRestHours,
					bestFocusPeriod,
					tasksFinished,
					projectsFinished,
					taskDeliveryAvgHours,
					projectDeliveryAvgHours,
					productivityScore,
				});
			} catch {}
		})();
	}, [selectedPeriod]);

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
				<Sidemenu />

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
								justifyContent: { xs: 'flex-start', md: 'space-between' },
								alignItems: { xs: 'stretch', md: 'center' },
								width: '100%',
								mb: 4,
							}}
						>
							{/* Left spacer (10%) */}
							<Box
								sx={{
									width: { xs: 0, md: '10%' },
									display: { xs: 'none', md: 'block' },
								}}
							/>

							{/* Tabs (centered in remaining 80%) */}
							<Box
								sx={{
									flex: { xs: '1 1 auto', md: '0 0 40%' },
									display: 'flex',
									justifyContent: { xs: 'center', md: 'flex-start' },
									alignItems: 'center',
									flexWrap: { xs: 'wrap', md: 'nowrap' },
									gap: '8px',
									width: { xs: '100%', md: '600px' },
									background: 'transparent',
									borderRadius: '100px',
										border: '1px solid rgba(255,255,255,0.24)',
										boxShadow: 'none',
										p: 0.5,
									height: 48,
									minHeight: 48,
									maxHeight: 48,
								}}
							>
								{periods.map((period) => (
									<Button
										key={period.key}
										variant={selectedPeriod === period.key ? 'solid' : 'plain'}
										onClick={() => setSelectedPeriod(period.key)}
										sx={{
											fontWeight: 600,
											fontSize: 16,
											display: 'flex',
											alignItems: 'center',
											height: 40,
											minHeight: 40,
											maxHeight: 40,
											borderRadius: '100px',
											px: 2.5,
												color: '#fff',
												background:
													selectedPeriod === period.key
														? 'var(--krona-accent-gradient)'
														: 'transparent',
												'&:hover': {
													background:
														selectedPeriod === period.key
															? 'var(--krona-accent-gradient-hover)'
															: 'rgba(255,255,255,0.08)',
												},
										}}
									>
										{period.label}
									</Button>
								))}
							</Box>

							{/* Spacer between tabs and button (10%) */}
							<Box
								sx={{
									width: { xs: 0, md: '10%' },
									display: { xs: 'none', md: 'block' },
								}}
							/>

							{/* Improve Productivity Button (right edge, 20%) */}
							<Box
								sx={{
									flex: { xs: '1 1 auto', md: '0 0 20%' },
									display: 'flex',
									justifyContent: { xs: 'stretch', md: 'flex-end' },
									mt: { xs: 2, md: 0 },
								}}
							>
								<Button
									component="a"
									href="/boost"
									startDecorator={<Lightbulb color="#fff" size={20} />}
									sx={{
										background: 'var(--krona-accent-gradient)',
										color: '#fff',
										height: '48px',
										borderRadius: '24px',
										px: 2.5,
										py: 1.2,
										fontWeight: 500,
										fontSize: '16px',
										boxShadow: '0 2px 8px 0 rgba(96,97,243,0.18)',
										'&:hover': {
											background: 'var(--krona-accent-gradient-hover)',
										},
									}}
									fullWidth
								>
									Improve Productivity
								</Button>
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
								emoji="⚡️"
								label="Average daily working time"
								value={`${metrics.avgDailyWorkHours.toFixed(2)} Hrs`}
								showUpArrow
								borderRight
								borderBottom
							/>
							<StatCard
								emoji="☕️️"
								label="Average daily resting time"
								value={`${metrics.avgDailyRestHours.toFixed(2)} Hrs`}
								showUpArrow
								borderBottom
							/>
							<StatCard
								emoji="🧠"
								label="Best focus period"
								value={metrics.bestFocusPeriod}
								borderRight
								borderBottom
							/>
							<StatCard
								emoji="✅"
								label="Tasks finished"
								value={String(metrics.tasksFinished)}
								showUpArrow
								borderBottom
							/>
							<StatCard
								emoji="🏆️"
								label="Projects finished"
								value={String(metrics.projectsFinished)}
								showUpArrow
								borderRight
								borderBottom
							/>
							<StatCard
								emoji="🕐"
								label="Task delivery average time"
								value={`${metrics.taskDeliveryAvgHours.toFixed(2)} Hrs`}
								showUpArrow
								borderBottom
							/>
							<StatCard
								emoji="🕐"
								label="Project delivery average time"
								value={`${metrics.projectDeliveryAvgHours.toFixed(2)} Hrs`}
								showUpArrow
								borderRight
							/>
							<StatCard
								emoji="💪"
								label="Productivity score"
								value={metrics.productivityScore}
							/>
						</Box>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
