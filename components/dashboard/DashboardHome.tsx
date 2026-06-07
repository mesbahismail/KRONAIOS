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
	Clock3,
	CalendarDays,
	ClipboardList,
} from 'lucide-react';
import KronaListDivider from '@/components/krona/KronaListDivider';
import KronaSearchCreateToolbar from '@/components/krona/KronaSearchCreateToolbar';
import KronaMoreMenuButton from '@/components/krona/KronaMoreMenuButton';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import DashboardNotesWidget from '@/components/dashboard/DashboardNotesWidget';
import DashboardRoutineWidget from '@/components/dashboard/DashboardRoutineWidget';
import DashboardPerformanceWidget from '@/components/dashboard/DashboardPerformanceWidget';
import Logo from '@/components/Logo';
import Background from '@/components/Background';
import PomodoroMiniWidget from '@/components/PomodoroMiniWidget';
import UserAccountControls from '@/components/UserAccountControls';
import ThemeToggle from '@/components/ThemeToggle';
import {
	kronaWidgetCardSx,
	kronaDateChipSx,
	kronaDropdownControlSx,
	kronaInputSx,
	kronaMenuItemDeleteSx,
	kronaPrimaryButtonSx,
	kronaPrimaryIconButtonSx,
	kronaSearchInputSx,
	kronaSecondaryIconButtonSx,
	kronaHeaderBarSx,
	kronaMenuSx,
	kronaMetaDotSx,
	kronaWidgetListItemSx,
	kronaWidgetListScrollSx,
	kronaWidgetMetricUnitSx,
	kronaWidgetMetricValueCompactSx,
	kronaHeaderActionsSx,
	kronaTaskCheckboxSx,
} from '@/lib/kronaStyles';
import type { TaskSortKey } from '@/components/dashboard/useDashboardTasks';
import { usePomodoroStats, usePomodoroTimer } from '@/components/PomodoroContext';
import { useTodayTasksFinished } from '@/components/dashboard/useDashboardPerformance';
import { supabase } from '@/lib/supabaseClient';
import {
	formatDecimalHours,
	secondsToDisplayHours,
} from '@/lib/taskTime';
import { useTopBarWidth } from '@/hooks/useTopBarWidth';
import DashboardTimerWidget from '@/components/dashboard/DashboardTimerWidget';
import DashboardRemindersWidget from '@/components/dashboard/DashboardRemindersWidget';
import {
	isDashboardTaskDone,
	useDashboardTasks,
	type DashboardTask,
} from '@/components/dashboard/useDashboardTasks';
import { DashboardLayoutProvider } from '@/components/dashboard/DashboardLayoutContext';
import DashboardOnboardingTour from '@/components/dashboard/DashboardOnboardingTour';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import DashboardWidgetScrollArea from '@/components/dashboard/DashboardWidgetScrollArea';
import { TaskListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';

function greetingPrefix() {
	const h = new Date().getHours();
	if (h < 12) return 'Morning';
	if (h < 17) return 'Afternoon';
	return 'Evening';
}

const cardSx = kronaWidgetCardSx;

const DashboardTasksAndTimer = React.memo(function DashboardTasksAndTimer() {
	const { format, formatHours, running, mode } = usePomodoroTimer();
	const {
		sortedTasks,
		loading: tasksLoading,
		selectedTask,
		selectedTaskId,
		setSelectedTaskId,
		sortBy,
		setSortBy,
		createTask,
		updateTask,
		deleteTask,
		setTaskCompleted,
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
	const activeTasks = React.useMemo(
		() => filteredTasks.filter((t) => !isDashboardTaskDone(t.status)),
		[filteredTasks],
	);
	const doneTasks = React.useMemo(
		() => filteredTasks.filter((t) => isDashboardTaskDone(t.status)),
		[filteredTasks],
	);
	const hasTasks = activeTasks.length > 0 || doneTasks.length > 0;

	const renderTaskRow = (task: DashboardTask) => {
		const isDone = isDashboardTaskDone(task.status);
		const isActiveForTimer = !isDone && task.id === selectedTaskId;
		const assignedLabel = task.assignedSeconds
			? task.assignedSeconds >= 3600
				? formatHours(task.assignedSeconds)
				: format(task.assignedSeconds)
			: '—';
		const workedLabel =
			task.totalTime >= 3600 ? formatHours(task.totalTime) : format(task.totalTime);
		const metaLine = `${task.project} · ${assignedLabel} assigned · ${workedLabel} worked`;

		return (
			<Box
				key={task.id}
				onClick={() => {
					if (isDone) return;
					setSelectedTaskId(isActiveForTimer ? null : task.id);
				}}
				sx={{
					...kronaWidgetListItemSx,
					borderRadius: '14px',
					border: isActiveForTimer
						? '1px solid color-mix(in srgb, #534fff 50%, transparent)'
						: '1px solid var(--krona-surface-border)',
					p: 1.25,
					cursor: isDone ? 'default' : 'pointer',
					opacity: isDone ? 0.72 : 1,
					bgcolor: isActiveForTimer
						? 'color-mix(in srgb, #534fff 22%, var(--krona-widget-bg))'
						: 'var(--krona-widget-bg)',
					'&:hover': {
						bgcolor: isActiveForTimer
							? 'color-mix(in srgb, #534fff 28%, var(--krona-widget-list-item-hover))'
							: 'var(--krona-widget-list-item-hover)',
					},
				}}
			>
				<Box
					sx={{
						display: 'flex',
						gap: 1.5,
						alignItems: 'center',
						minWidth: 0,
					}}
				>
					<Checkbox
						checked={isDone}
						variant={isDone ? 'solid' : 'outlined'}
						color="primary"
						onClick={(e) => e.stopPropagation()}
						onChange={() => void setTaskCompleted(task.id, !isDone)}
						sx={{
							...kronaTaskCheckboxSx,
							alignSelf: 'center',
							background: isDone
								? 'var(--krona-accent-gradient)'
								: 'transparent',
							border: isDone
								? 'none'
								: '1.5px solid color-mix(in srgb, var(--krona-text) 40%, transparent)',
							'&:hover': {
								background: isDone
									? 'var(--krona-accent-gradient-hover)'
									: 'color-mix(in srgb, var(--krona-text) 6%, transparent)',
							},
						}}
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
								textDecoration: isDone ? 'line-through' : 'none',
							}}
						>
							{task.name}
						</Typography>
						<Typography
							level="body-xs"
							sx={{
								color: 'var(--krona-text-muted)',
								mt: 0.25,
								display: 'flex',
								alignItems: 'center',
								gap: 0.75,
								minWidth: 0,
								overflow: 'hidden',
								whiteSpace: 'nowrap',
							}}
							title={metaLine}
						>
							<Box
								component="span"
								sx={{
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									minWidth: 0,
									flexShrink: 1,
								}}
							>
								{task.project}
							</Box>
							<Box component="span" sx={kronaMetaDotSx} aria-hidden />
							<Box component="span" sx={{ flexShrink: 0 }}>
								{assignedLabel} assigned
							</Box>
							<Box component="span" sx={kronaMetaDotSx} aria-hidden />
							<Box component="span" sx={{ flexShrink: 0 }}>
								{workedLabel} worked
							</Box>
						</Typography>
					</Box>
					<Dropdown>
						<MenuButton
							slots={{ root: KronaMoreMenuButton }}
							slotProps={{
								root: {
									onClick: (e: React.MouseEvent) => e.stopPropagation(),
								},
							}}
						/>
						<Menu
							placement="bottom-end"
							modifiers={[
								{
									name: 'offset',
									options: { offset: [0, 16] },
								},
							]}
							onClick={(e) => e.stopPropagation()}
							sx={kronaMenuSx}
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
								sx={kronaMenuItemDeleteSx}
							>
								Delete
							</MenuItem>
						</Menu>
					</Dropdown>
				</Box>
			</Box>
		);
	};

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
			setNewTaskHours(formatDecimalHours(task.assignedSeconds / 3600));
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
			<DashboardWidgetShell
				id="tasks"
				sx={{
					minHeight: 0,
					height: { md: '100%' },
					display: 'flex',
					flexDirection: 'column',
				}}
			>
				<DashboardWidgetHeader
					widgetId="tasks"
					title="My tasks"
					href="/projects"
					actions={
						<IconButton
							size="sm"
							aria-label="Add task"
							onClick={() => setAddOpen(true)}
							sx={kronaPrimaryIconButtonSx}
						>
							<Plus size={18} />
						</IconButton>
					}
				/>
				<KronaSearchCreateToolbar
					searchPlaceholder="Search for a task"
					searchValue={taskSearch}
					onSearchChange={setTaskSearch}
					sx={{ mb: 1.5, flexShrink: 0 }}
					endSlot={
						<Select
							value={sortBy}
							onChange={(_, v) => setSortBy((v as TaskSortKey) || 'newest')}
							sx={{ ...kronaDropdownControlSx, minWidth: 130 }}
						>
							<Option value="newest">Newest</Option>
							<Option value="oldest">Oldest</Option>
							<Option value="name">Name</Option>
							<Option value="timeWorked">Time worked</Option>
						</Select>
					}
				/>
				<DashboardWidgetScrollArea sx={kronaWidgetListScrollSx}>
					{tasksLoading ? (
						<TaskListSkeleton />
					) : !hasTasks ? (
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
						<>
							{activeTasks.map(renderTaskRow)}
							{doneTasks.length > 0 && (
								<>
									<KronaListDivider label="Done" />
									{doneTasks.map(renderTaskRow)}
								</>
							)}
						</>
					)}
				</DashboardWidgetScrollArea>
			</DashboardWidgetShell>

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

			<DashboardWidgetShell
				id="timer"
				sx={{
					minHeight: 0,
					height: { md: '100%' },
					display: 'flex',
					flexDirection: 'column',
					flex: 1,
				}}
			>
				<DashboardWidgetHeader
					widgetId="timer"
					title="Timer"
					actions={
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
					}
				/>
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
			</DashboardWidgetShell>
		</>
	);
});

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

const DashboardWorkHoursCard = React.memo(function DashboardWorkHoursCard() {
	const { todayTotal } = usePomodoroStats();
	const tasksFinished = useTodayTasksFinished();
	const safeToday =
		todayTotal && typeof todayTotal === 'object' && 'work' in todayTotal
			? todayTotal
			: { work: 0, rest: 0 };

	const workHrs = secondsToDisplayHours(safeToday.work);
	const restHrs = secondsToDisplayHours(safeToday.rest);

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
				href="/performance"
				mb={1.5}
			/>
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
				<TodayProgressStat
					label="Tasks finished"
					value={String(tasksFinished)}
				/>
			</Box>
		</DashboardWidgetShell>
	);
});

export default function DashboardHome() {
	const mobileHeaderRef = React.useRef<HTMLElement>(null);
	const desktopHeaderRef = React.useRef<HTMLElement>(null);
	const [firstName, setFirstName] = React.useState('');
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(mobileHeaderRef);
	useTopBarWidth(desktopHeaderRef);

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
				ref={mobileHeaderRef}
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
						<Logo width={32} height={32} gradient />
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
					<Box sx={kronaHeaderActionsSx}>
						<ThemeToggle />
						<UserAccountControls />
					</Box>
				</Box>
				<Box
					data-tour="dashboard-header"
					sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}
				>
					<PomodoroMiniWidget />
				</Box>
			</Box>

			{/* Tablet/desktop header */}
			<Box
				ref={desktopHeaderRef}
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
					<Logo width={32} height={32} gradient />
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
					data-tour="dashboard-header"
					sx={{
						flex: '1 1 auto',
						display: 'flex',
						justifyContent: 'center',
						minWidth: 0,
						width: '100%',
						maxWidth: '100%',
						px: 1,
					}}
				>
					<PomodoroMiniWidget />
				</Box>
				<Box sx={kronaHeaderActionsSx}>
					<Chip
						variant="soft"
						color="neutral"
						startDecorator={<CalendarDays size={16} aria-hidden />}
						sx={{
							...kronaDateChipSx,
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
					<DashboardLayoutProvider>
						<DashboardTasksAndTimer />
						<DashboardNotesWidget />

						<DashboardRoutineWidget />

						<DashboardWorkHoursCard />

						<DashboardRemindersWidget />

						<DashboardPerformanceWidget />
					</DashboardLayoutProvider>
				</Box>
			</Box>

			<React.Suspense fallback={null}>
				<DashboardOnboardingTour />
			</React.Suspense>
		</Box>
	);
}
