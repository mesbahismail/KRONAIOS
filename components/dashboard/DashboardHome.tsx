'use client';

import * as React from 'react';
import NextLink from 'next/link';
import {
	Box,
	Typography,
	Button,
	Input,
	Checkbox,
	IconButton,
	Chip,
	Modal,
	ModalDialog,
	FormControl,
	FormLabel,
	Select,
	Option,
	Dropdown,
	Menu,
	MenuButton,
	MenuItem,
} from '@mui/joy';
import {
	Plus,
	Search as SearchIcon,
	ArrowUpRight,
	Zap,
	Clock3,
	CalendarDays,
	Settings,
	ArrowRight,
	ClipboardList,
	MoreVertical,
} from 'lucide-react';
import DashboardNotesWidget from '@/components/dashboard/DashboardNotesWidget';
import Logo from '@/components/Logo';
import Background from '@/components/Background';
import PomodoroMiniWidget from '@/components/PomodoroMiniWidget';
import UserAccountControls from '@/components/UserAccountControls';
import ThemeToggle from '@/components/ThemeToggle';
import {
	kronaWidgetCardSx,
	kronaInputSx,
	kronaPrimaryButtonSx,
	kronaPrimaryIconButtonSx,
	kronaSecondaryIconButtonSx,
	kronaHeaderBarSx,
} from '@/lib/kronaStyles';
import type { TaskSortKey } from '@/components/dashboard/useDashboardTasks';
import { usePomodoroStats, usePomodoroTimer } from '@/components/PomodoroContext';
import { supabase } from '@/lib/supabaseClient';
import DashboardTimerWidget from '@/components/dashboard/DashboardTimerWidget';
import ReminderTypeIcon from '@/components/ReminderTypeIcon';
import { useDashboardTasks } from '@/components/dashboard/useDashboardTasks';

function daysUntilLabel(dateIso: string) {
	const now = new Date();
	const due = new Date(dateIso);
	const diff = due.getTime() - now.getTime();
	if (diff < 0) return 'Overdue';
	const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
	if (days === 0) return 'Today';
	if (days === 1) return '1 day left';
	return `${days} days left`;
}

function greetingPrefix() {
	const h = new Date().getHours();
	if (h < 12) return 'Morning';
	if (h < 17) return 'Afternoon';
	return 'Evening';
}

const cardSx = kronaWidgetCardSx;

function WidgetTitle({
	href,
	children,
}: {
	href?: string;
	children: React.ReactNode;
}) {
	const inner = (
		<Typography
			level="title-lg"
			component={href ? 'span' : 'div'}
			sx={{
				color: 'var(--krona-text)',
				fontWeight: 700,
				fontFamily: 'Poppins, sans-serif',
				...(href
					? {
							cursor: 'pointer',
							width: 'fit-content',
							borderRadius: '10px',
							px: 0.5,
							mx: -0.5,
							transition: 'color 0.2s, background 0.2s',
							'&:hover': {
								color: 'var(--krona-text)',
								background: 'var(--krona-secondary-bg)',
							},
						}
					: {}),
			}}
		>
			{children}
		</Typography>
	);
	if (!href) return inner;
	return (
		<NextLink href={href} style={{ textDecoration: 'none' }}>
			<Box
				sx={{
					display: 'inline-flex',
					alignItems: 'center',
					gap: 0.5,
					'& .krona-widget-title-arrow': {
						opacity: 0,
						transform: 'translateX(-4px)',
						transition: 'opacity 0.2s, transform 0.2s',
					},
					'&:hover .krona-widget-title-arrow': {
						opacity: 1,
						transform: 'translateX(0)',
					},
				}}
			>
				{inner}
				<ArrowRight
					className="krona-widget-title-arrow"
					size={18}
					color="rgba(200, 210, 255, 0.95)"
				/>
			</Box>
		</NextLink>
	);
}

const DashboardTasksAndTimer = React.memo(function DashboardTasksAndTimer() {
	const { format, formatHours, running, mode } = usePomodoroTimer();
	const {
		sortedTasks,
		selectedTask,
		selectedTaskId,
		setSelectedTaskId,
		sortBy,
		setSortBy,
		createTask,
		updateTask,
		deleteTask,
		projects,
	} = useDashboardTasks({ running, mode });
	const [taskSearch, setTaskSearch] = React.useState('');
	const [addOpen, setAddOpen] = React.useState(false);
	const [editingTaskId, setEditingTaskId] = React.useState<string | null>(null);
	const [newTaskName, setNewTaskName] = React.useState('');
	const [newTaskProjectId, setNewTaskProjectId] = React.useState<string | null>(
		null,
	);
	const [newTaskHours, setNewTaskHours] = React.useState('1');
	const [newTaskHasTime, setNewTaskHasTime] = React.useState(true);
	const [newTaskDeadline, setNewTaskDeadline] = React.useState('');
	const [newTaskReminder, setNewTaskReminder] = React.useState(false);
	const [savingTask, setSavingTask] = React.useState(false);

	const filteredTasks = React.useMemo(
		() =>
			sortedTasks.filter((t) =>
				t.name.toLowerCase().includes(taskSearch.trim().toLowerCase()),
			),
		[sortedTasks, taskSearch],
	);
	const displayTasks = filteredTasks.slice(0, 12);

	const resetTaskForm = () => {
		setEditingTaskId(null);
		setNewTaskName('');
		setNewTaskHours('1');
		setNewTaskHasTime(true);
		setNewTaskDeadline('');
		setNewTaskReminder(false);
		setNewTaskProjectId(null);
	};

	const openEditTask = (task: (typeof sortedTasks)[number]) => {
		setEditingTaskId(task.id);
		setNewTaskName(task.name);
		setNewTaskProjectId(task.projectId);
		if (task.assignedSeconds && task.assignedSeconds > 0) {
			setNewTaskHasTime(true);
			setNewTaskHours(String(task.assignedSeconds / 3600));
		} else {
			setNewTaskHasTime(false);
			setNewTaskHours('');
		}
		setNewTaskDeadline('');
		setNewTaskReminder(false);
		setAddOpen(true);
	};

	const handleSaveTask = async () => {
		if (!newTaskName.trim()) return;
		setSavingTask(true);
		if (editingTaskId) {
			const ok = await updateTask(editingTaskId, {
				name: newTaskName,
				projectId: newTaskProjectId,
				assignedHours:
					newTaskHasTime && newTaskHours.trim()
						? Number(newTaskHours) || 0
						: null,
			});
			setSavingTask(false);
			if (ok) {
				setAddOpen(false);
				resetTaskForm();
			}
			return;
		}
		const deadline = newTaskDeadline
			? new Date(`${newTaskDeadline}T23:59:59`)
			: null;
		const id = await createTask({
			name: newTaskName,
			projectId: newTaskProjectId,
			assignedHours:
				newTaskHasTime && newTaskHours.trim()
					? Number(newTaskHours) || 0
					: null,
			deadline,
			addToReminders: newTaskReminder && Boolean(deadline),
		});
		setSavingTask(false);
		if (id) {
			setAddOpen(false);
			resetTaskForm();
		}
	};

	return (
		<>
			<Box
				sx={{
					...cardSx,
					gridColumn: { xs: '1', md: '1' },
					gridRow: { md: '1 / 3' },
					order: { xs: 1, md: 'unset' },
					p: 3,
					minHeight: 0,
					height: { md: '100%' },
					display: 'flex',
					flexDirection: 'column',
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						mb: 1.5,
						gap: 1,
					}}
				>
					<WidgetTitle href="/projects">Tasks</WidgetTitle>
					<IconButton
						size="sm"
						aria-label="Add task"
						onClick={() => setAddOpen(true)}
						sx={kronaPrimaryIconButtonSx}
					>
						<Plus size={18} />
					</IconButton>
				</Box>
				<Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
					<Input
						startDecorator={<SearchIcon size={16} />}
						placeholder="Search for a task"
						value={taskSearch}
						onChange={(e) => setTaskSearch(e.target.value)}
						sx={{ ...kronaInputSx, flex: 1, minWidth: 140 }}
					/>
					<Select
						value={sortBy}
						onChange={(_, v) => setSortBy((v as TaskSortKey) || 'newest')}
						sx={{ ...kronaInputSx, minWidth: 130 }}
					>
						<Option value="newest">Newest</Option>
						<Option value="oldest">Oldest</Option>
						<Option value="name">Name</Option>
						<Option value="timeWorked">Time worked</Option>
					</Select>
				</Box>
				<Box
					sx={{
						display: 'flex',
						flexDirection: 'column',
						gap: 1.25,
						flex: 1,
						minHeight: 0,
						overflow: 'auto',
					}}
				>
					{displayTasks.length === 0 ? (
						<Box
							sx={{
								flex: 1,
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'center',
								textAlign: 'center',
								gap: 1.5,
								py: 2,
							}}
						>
							<ClipboardList
								size={48}
								strokeWidth={1.25}
								color="var(--krona-text)"
								style={{ opacity: 0.48 }}
								aria-hidden
							/>
							<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', maxWidth: 240 }}>
								No tasks yet. Add one to track time and stay on top of your work.
							</Typography>
							<Button size="sm" onClick={() => setAddOpen(true)} sx={kronaPrimaryButtonSx}>
								Add task
							</Button>
						</Box>
					) : (
						displayTasks.map((task) => {
							const checked = task.id === selectedTaskId;
							const assignedLabel = task.assignedSeconds
								? task.assignedSeconds >= 3600
									? formatHours(task.assignedSeconds)
									: format(task.assignedSeconds)
								: '—';
							const workedLabel =
								task.totalTime >= 3600
									? formatHours(task.totalTime)
									: format(task.totalTime);
							const metaLine = `${task.project} · ${assignedLabel} assigned • ${workedLabel} worked`;

							return (
								<Box
									key={task.id}
									onClick={() => setSelectedTaskId(checked ? null : task.id)}
									sx={{
										borderRadius: '14px',
										border: checked
											? '1px solid color-mix(in srgb, #534fff 50%, transparent)'
											: '1px solid var(--krona-surface-border)',
										p: 1.25,
										cursor: 'pointer',
										bgcolor: checked
											? 'color-mix(in srgb, #534fff 14%, transparent)'
											: 'var(--krona-surface-bg)',
										'&:hover': {
											bgcolor: checked
												? 'color-mix(in srgb, #534fff 18%, transparent)'
												: 'color-mix(in srgb, var(--krona-text) 12%, transparent)',
										},
									}}
								>
									<Box
										sx={{
											display: 'flex',
											gap: 1,
											alignItems: 'flex-start',
											minWidth: 0,
										}}
									>
										<Checkbox
											size="sm"
											checked={checked}
											onClick={(e) => e.stopPropagation()}
											onChange={() =>
												setSelectedTaskId(checked ? null : task.id)
											}
											sx={{ mt: 0.25, flexShrink: 0 }}
										/>
										<Box sx={{ minWidth: 0, flex: 1 }}>
											<Typography
												level="title-sm"
												sx={{
													color: 'var(--krona-text)',
													fontWeight: 600,
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												}}
											>
												{task.name}
											</Typography>
											<Typography
												level="body-xs"
												sx={{
													color: 'var(--krona-text-muted)',
													mt: 0.25,
													whiteSpace: 'nowrap',
													overflow: 'hidden',
													textOverflow: 'ellipsis',
												}}
												title={metaLine}
											>
												{metaLine}
											</Typography>
										</Box>
										<Dropdown>
											<MenuButton
												slots={{ root: IconButton }}
												slotProps={{
													root: {
														size: 'sm',
														variant: 'plain',
														sx: {
															...kronaSecondaryIconButtonSx,
															flexShrink: 0,
															mt: 0.125,
														},
														onClick: (e: React.MouseEvent) =>
															e.stopPropagation(),
													},
												}}
											>
												<MoreVertical size={16} />
											</MenuButton>
											<Menu
												placement="bottom-end"
												onClick={(e) => e.stopPropagation()}
												sx={{
													background: 'var(--krona-surface-bg)',
													border: '1px solid var(--krona-surface-border)',
													backdropFilter: 'blur(20px)',
												}}
											>
												<MenuItem
													onClick={(e) => {
														e.stopPropagation();
														openEditTask(task);
													}}
												>
													Edit
												</MenuItem>
												<MenuItem
													onClick={(e) => {
														e.stopPropagation();
														void deleteTask(task.id);
													}}
												>
													Delete
												</MenuItem>
											</Menu>
										</Dropdown>
									</Box>
								</Box>
							);
						})
					)}
				</Box>
			</Box>

			<Modal
				open={addOpen}
				onClose={() => {
					setAddOpen(false);
					resetTaskForm();
				}}
			>
				<ModalDialog
					sx={{
						borderRadius: '20px',
						border: '1px solid var(--krona-surface-border)',
						background: 'color-mix(in srgb, #1a102e 92%, transparent)',
						backdropFilter: 'blur(20px)',
						color: 'var(--krona-text)',
						maxWidth: 400,
					}}
				>
					<Typography level="h4" sx={{ mb: 2, color: 'var(--krona-text)' }}>
						{editingTaskId ? 'Edit task' : 'New task'}
					</Typography>
					<FormControl sx={{ mb: 2 }}>
						<FormLabel sx={{ color: '#fff' }}>Task name</FormLabel>
						<Input
							value={newTaskName}
							onChange={(e) => setNewTaskName(e.target.value)}
							sx={kronaInputSx}
						/>
					</FormControl>
					<FormControl sx={{ mb: 2 }}>
						<FormLabel sx={{ color: '#fff' }}>Project</FormLabel>
						<Select
							value={newTaskProjectId ?? ''}
							onChange={(_, v) =>
								setNewTaskProjectId(v ? String(v) : null)
							}
							placeholder="Unassigned"
							sx={kronaInputSx}
						>
							<Option value="">Unassigned</Option>
							{projects.map((p) => (
								<Option key={p.id} value={p.id}>
									{p.name}
								</Option>
							))}
						</Select>
					</FormControl>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
						<Checkbox
							checked={newTaskHasTime}
							onChange={(e) => setNewTaskHasTime(e.target.checked)}
							sx={{ color: 'var(--krona-text)' }}
						/>
						<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
							Assign estimated time
						</Typography>
					</Box>
					{newTaskHasTime && (
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: 'var(--krona-text)' }}>
								Assigned time (hours)
							</FormLabel>
							<Input
								type="number"
								slotProps={{ input: { min: 0, step: 0.25 } }}
								value={newTaskHours}
								onChange={(e) => setNewTaskHours(e.target.value)}
								placeholder="Optional"
								sx={kronaInputSx}
							/>
						</FormControl>
					)}
					{!editingTaskId && (
						<>
							<FormControl sx={{ mb: 2 }}>
								<FormLabel sx={{ color: 'var(--krona-text)' }}>Deadline</FormLabel>
								<Input
									type="date"
									value={newTaskDeadline}
									onChange={(e) => setNewTaskDeadline(e.target.value)}
									sx={kronaInputSx}
								/>
							</FormControl>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
								<Checkbox
									checked={newTaskReminder}
									disabled={!newTaskDeadline}
									onChange={(e) => setNewTaskReminder(e.target.checked)}
									sx={{ color: 'var(--krona-text)' }}
								/>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
									Add to reminders
								</Typography>
							</Box>
						</>
					)}
					<Button
						fullWidth
						loading={savingTask}
						onClick={() => void handleSaveTask()}
						sx={kronaPrimaryButtonSx}
					>
						{editingTaskId ? 'Save changes' : 'Create task'}
					</Button>
				</ModalDialog>
			</Modal>

			<Box
				sx={{
					...cardSx,
					gridColumn: { xs: '1', md: '2' },
					gridRow: { md: '1 / 3' },
					order: { xs: 2, md: 'unset' },
					p: 3,
					minHeight: 0,
					height: { md: '100%' },
					display: 'flex',
					flexDirection: 'column',
					flex: 1,
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						mb: 1.5,
						gap: 1,
						flexShrink: 0,
					}}
				>
					<WidgetTitle>Timer</WidgetTitle>
					<NextLink href="/settings?tab=timer" style={{ display: 'inline-flex' }}>
						<IconButton
							component="span"
							size="sm"
							aria-label="Timer duration settings"
							sx={kronaSecondaryIconButtonSx}
						>
							<Clock3 size={18} />
						</IconButton>
					</NextLink>
				</Box>
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						justifyContent: 'center',
						minHeight: 0,
						width: '100%',
					}}
				>
					<DashboardTimerWidget selectedTaskLabel={selectedTask?.name} />
				</Box>
			</Box>
		</>
	);
});

const DashboardWorkHoursCard = React.memo(function DashboardWorkHoursCard() {
	const { todayTotal, last7Days } = usePomodoroStats();
	const safeToday =
		todayTotal && typeof todayTotal === 'object' && 'work' in todayTotal
			? todayTotal
			: { work: 0, rest: 0 };

	const daysForChart = React.useMemo(() => {
		const arr = Array.isArray(last7Days) ? [...last7Days].slice(0, 7) : [];
		return arr.reverse();
	}, [last7Days]);

	const maxBar = Math.max(
		1,
		...daysForChart.map((d) => Math.max(d.work || 0, d.rest || 0)),
	);

	const workWeekSeconds = daysForChart.reduce((s, d) => s + (d.work || 0), 0);
	const restWeekSeconds = daysForChart.reduce((s, d) => s + (d.rest || 0), 0);

	return (
		<Box
			sx={{
				...cardSx,
				gridColumn: { xs: '1', md: '2' },
				gridRow: { md: '3' },
				order: { xs: 5, md: 'unset' },
				p: 3,
				minHeight: 0,
				height: { md: '100%' },
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Box sx={{ mb: 1.5, flexShrink: 0 }}>
				<WidgetTitle href="/performance">Work hours</WidgetTitle>
			</Box>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'flex-end',
					justifyContent: 'space-between',
					gap: 1,
					flex: 1,
					minHeight: 80,
					px: 0.5,
				}}
			>
				{daysForChart.map((d, idx) => {
					const h = Math.round((d.work / maxBar) * 100);
					const barKey =
						typeof d.key === 'string'
							? d.key
							: d.date instanceof Date
								? d.date.toISOString().slice(0, 10)
								: `d-${idx}`;
					return (
						<Box
							key={barKey}
							title={barKey}
							sx={{
								flex: 1,
								minWidth: 8,
								height: `${Math.max(8, h)}%`,
								borderRadius: '10px',
								background: 'var(--krona-accent-gradient)',
								opacity: 0.85,
							}}
						/>
					);
				})}
			</Box>
			<Typography
				level="body-sm"
				sx={{ mt: 1.5, color: 'rgba(255,255,255,0.75)', flexShrink: 0 }}
			>
				Work: {(safeToday.work / 3600).toFixed(2)} hrs today · Rest:{' '}
				{(safeToday.rest / 3600).toFixed(2)} hrs
			</Typography>
			<Typography
				level="body-xs"
				sx={{ color: 'rgba(255,255,255,0.5)', mt: 0.5, flexShrink: 0 }}
			>
				Week work {(workWeekSeconds / 3600).toFixed(2)} hrs · Week rest{' '}
				{(restWeekSeconds / 3600).toFixed(2)} hrs
			</Typography>
		</Box>
	);
});

const DashboardPerformanceCard = React.memo(function DashboardPerformanceCard() {
	const { last7Days } = usePomodoroStats();
	const daysForChart = React.useMemo(() => {
		const arr = Array.isArray(last7Days) ? [...last7Days].slice(0, 7) : [];
		return arr.reverse();
	}, [last7Days]);
	const workWeekSeconds = daysForChart.reduce((s, d) => s + (d.work || 0), 0);
	const avgDailyWork = workWeekSeconds / 7;
	const avgHours = (avgDailyWork / 3600).toFixed(2);

	return (
		<Box
			sx={{
				...cardSx,
				gridColumn: { xs: '1', md: '3' },
				gridRow: { md: '3' },
				order: { xs: 7, md: 'unset' },
				p: 3,
				minHeight: 0,
				justifyContent: 'space-between',
			}}
		>
			<Box sx={{ mb: 1 }}>
				<WidgetTitle href="/performance">Performance</WidgetTitle>
			</Box>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<Typography
					level="h2"
					sx={{
						color: '#fff',
						fontWeight: 700,
						background:
							'linear-gradient(to bottom, #fff, rgba(220,220,220,0.75))',
						WebkitBackgroundClip: 'text',
						WebkitTextFillColor: 'transparent',
					}}
				>
					{avgHours} Hrs
				</Typography>
				<Typography sx={{ color: 'rgba(144, 238, 144, 0.95)' }}>
					<ArrowUpRight size={28} strokeWidth={2.5} />
				</Typography>
			</Box>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
				<Zap size={18} color="#c4b5fd" />
				<Typography level="body-sm" sx={{ color: 'rgba(255,255,255,0.7)' }}>
					Average daily working time (7d)
				</Typography>
			</Box>
		</Box>
	);
});

export default function DashboardHome() {
	const [firstName, setFirstName] = React.useState('');
	const [routinePreview, setRoutinePreview] = React.useState<{
		label: string;
		range: string;
	}>({ label: 'Breakfast', range: '8:00 – 9:00' });
	const [reminderPreview, setReminderPreview] = React.useState<{
		type: string;
		name: string;
		due: string;
		badge: string;
	} | null>(null);
	const [dateLabel, setDateLabel] = React.useState('');

	React.useEffect(() => {
		setDateLabel(
			new Date().toLocaleDateString('en-US', {
				weekday: 'short',
				month: 'short',
				day: 'numeric',
			}),
		);
	}, []);

	React.useEffect(() => {
		(async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (!user) return;
				const { data: personal } = await supabase
					.from('personal')
					.select('first_name')
					.eq('user_id', user.id)
					.maybeSingle();
				const fn = personal?.first_name?.trim();
				if (fn) setFirstName(fn);
				else {
					const meta = user.user_metadata as Record<string, unknown> | undefined;
					const fromMeta =
						(typeof meta?.first_name === 'string' && meta.first_name) || '';
					setFirstName(fromMeta || user.email?.split('@')[0] || 'there');
				}

				const { data: rRows } = await supabase
					.from('routine')
					.select('activity_name, activity_start_time')
					.eq('user_id', user.id)
					.order('activity_start_time', { ascending: true });
				if (rRows && rRows.length > 0) {
					const first = rRows[0];
					const start = first.activity_start_time.slice(0, 5);
					const next = rRows[1]?.activity_start_time?.slice(0, 5) ?? '—';
					setRoutinePreview({
						label: first.activity_name,
						range: `${start} – ${next}`,
					});
				} else {
					setRoutinePreview({
						label: 'Breakfast',
						range: '8:00 – 9:00',
					});
				}

				const { data: rem } = await supabase
					.from('reminders')
					.select('name, type, due_date, date_created')
					.eq('user_id', user.id)
					.order('due_date', { ascending: true })
					.limit(1);
				if (rem && rem[0]) {
					const row = rem[0];
					const due = row.due_date ?? row.date_created;
					setReminderPreview({
						type: row.type || 'Work',
						name: row.name,
						due: new Date(due).toLocaleDateString('en-US', {
							weekday: 'long',
							month: '2-digit',
							day: '2-digit',
							year: 'numeric',
						}),
						badge: daysUntilLabel(due),
					});
				} else setReminderPreview(null);
			} catch {
				/* ignore */
			}
		})();
	}, []);

	React.useEffect(() => {
		if (typeof window === 'undefined') return;
		const mq = window.matchMedia('(min-width: 900px)');
		const html = document.documentElement;
		const body = document.body;
		const apply = () => {
			if (mq.matches) {
				html.style.overflow = 'hidden';
				body.style.overflow = 'hidden';
			} else {
				html.style.overflow = '';
				body.style.overflow = '';
			}
		};
		apply();
		mq.addEventListener('change', apply);
		return () => {
			mq.removeEventListener('change', apply);
			html.style.overflow = '';
			body.style.overflow = '';
		};
	}, []);

	return (
		<Box
			sx={{
				position: 'relative',
				height: { xs: 'auto', md: '100%' },
				maxHeight: { xs: 'none', md: '100%' },
				minHeight: { xs: '100dvh', md: 0 },
				overflow: { xs: 'auto', md: 'hidden' },
				color: 'var(--krona-text)',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Background />
			{/* Mobile header */}
			<Box
				component="header"
				sx={{
					display: { xs: 'flex', sm: 'none' },
					flexDirection: 'column',
					gap: 1,
					position: 'fixed',
					top: 0,
					left: 0,
					right: 0,
					zIndex: 1300,
					px: 2,
					py: 1.25,
					...kronaHeaderBarSx,
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1.5,
						width: '100%',
						minWidth: 0,
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
						<Logo width={32} height={32} />
						<Typography
							level="h4"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 700,
								fontFamily: 'Poppins, sans-serif',
								fontSize: '1rem',
								whiteSpace: 'nowrap',
								overflow: 'hidden',
								textOverflow: 'ellipsis',
							}}
						>
							{greetingPrefix()}, {firstName || 'there'}!
						</Typography>
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
						<ThemeToggle />
						<UserAccountControls />
					</Box>
				</Box>
				<Box sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
					<PomodoroMiniWidget />
				</Box>
			</Box>

			{/* Tablet/desktop header */}
			<Box
				component="header"
				sx={{
					display: { xs: 'none', sm: 'flex' },
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 2,
					position: 'fixed',
					top: 0,
					left: 0,
					right: 0,
					zIndex: 1300,
					minHeight: 'var(--krona-top-height, 60px)',
					px: 3,
					py: 1.25,
					...kronaHeaderBarSx,
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0, flex: '0 1 auto' }}>
					<Logo width={32} height={32} />
					<Typography
						level="h4"
						sx={{
							color: 'var(--krona-text)',
							fontWeight: 700,
							fontFamily: 'Poppins, sans-serif',
							fontSize: { sm: '1.1rem', md: '1.25rem' },
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						{greetingPrefix()}, {firstName || 'there'}!
					</Typography>
				</Box>
				<Box
					sx={{
						flex: '1 1 auto',
						display: 'flex',
						justifyContent: 'center',
						minWidth: 0,
						px: 1,
					}}
				>
					<PomodoroMiniWidget />
				</Box>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
					<Chip
						variant="soft"
						color="neutral"
						startDecorator={<CalendarDays size={16} aria-hidden />}
						sx={{
							display: { xs: 'none', md: 'inline-flex' },
							background: 'none',
							color: 'var(--krona-text)',
							fontSize: 15,
						}}
					>
						{dateLabel || '—'}
					</Chip>
					<ThemeToggle />
					<UserAccountControls />
				</Box>
			</Box>

			<Box
				sx={{
					pt: {
						xs: 'calc(118px + 24px)',
						sm: 'calc(var(--krona-top-height, 60px) + 24px)',
					},
					pb: 3,
					px: 3,
					width: '100%',
					boxSizing: 'border-box',
					flex: 1,
					minHeight: 0,
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
				}}
			>
				<Box
					sx={{
						display: 'grid',
						gap: 2,
						width: '100%',
						flex: 1,
						minHeight: 0,
						maxHeight: '100%',
						height: { md: '100%' },
						overflowY: { xs: 'visible', md: 'hidden' },
						pb: { xs: 4, md: 0 },
						overflowX: 'hidden',
						gridTemplateColumns: {
							xs: '1fr',
							md: 'minmax(0, 1.05fr) minmax(0, 1fr) minmax(0, 0.95fr)',
						},
						gridTemplateRows: {
							xs: 'none',
							md: 'repeat(3, minmax(0, 1fr))',
						},
					}}
				>
					<DashboardTasksAndTimer />
					<DashboardNotesWidget />

					{/* Routine */}
					<Box
						sx={{
							...cardSx,
							gridColumn: { xs: '1', md: '3' },
							gridRow: { md: '1' },
							order: { xs: 3, md: 'unset' },
							p: 3,
							minHeight: 0,
							justifyContent: 'space-between',
						}}
					>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								mb: 1,
							}}
						>
							<WidgetTitle href="/routine">Routine</WidgetTitle>
							<NextLink href="/routine" style={{ display: 'inline-flex' }}>
								<IconButton
									component="span"
									size="sm"
									aria-label="Routine settings"
									sx={kronaSecondaryIconButtonSx}
								>
									<Settings size={18} />
								</IconButton>
							</NextLink>
						</Box>
						<Typography level="title-md" sx={{ color: '#fff' }}>
							{routinePreview.label}
						</Typography>
						<Typography level="body-sm" sx={{ color: 'rgba(255,255,255,0.65)' }}>
							{routinePreview.range}
						</Typography>
					</Box>

					<DashboardWorkHoursCard />

					{/* Reminders */}
					<Box
						sx={{
							...cardSx,
							gridColumn: { xs: '1', md: '3' },
							gridRow: { md: '2' },
							order: { xs: 6, md: 'unset' },
							p: 3,
							minHeight: 0,
							justifyContent: 'space-between',
						}}
					>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								mb: 1,
							}}
						>
							<WidgetTitle href="/reminders">Reminders</WidgetTitle>
							<NextLink href="/reminders" style={{ display: 'inline-flex' }}>
								<IconButton
									component="span"
									size="sm"
									aria-label="Add reminder"
									sx={kronaPrimaryIconButtonSx}
								>
									<Plus size={16} />
								</IconButton>
							</NextLink>
						</Box>
						{reminderPreview ? (
							<Box>
								<Typography
									level="title-sm"
									sx={{
										color: '#fff',
										display: 'flex',
										alignItems: 'center',
										gap: 0.75,
									}}
								>
									<ReminderTypeIcon type={reminderPreview.type} size={16} />
									{reminderPreview.name}
								</Typography>
								<Typography level="body-xs" sx={{ color: 'rgba(255,255,255,0.55)' }}>
									{reminderPreview.due}
								</Typography>
								<Chip
									size="sm"
									color="danger"
									variant="soft"
									sx={{ mt: 1, fontWeight: 600 }}
								>
									{reminderPreview.badge}
								</Chip>
							</Box>
						) : (
							<Typography level="body-sm" sx={{ color: 'rgba(255,255,255,0.6)' }}>
								No upcoming reminders.{' '}
								<NextLink href="/reminders" style={{ color: '#a5b8fc' }}>
									Add one
								</NextLink>
								.
							</Typography>
						)}
					</Box>

					<DashboardPerformanceCard />
				</Box>
			</Box>
		</Box>
	);
}
