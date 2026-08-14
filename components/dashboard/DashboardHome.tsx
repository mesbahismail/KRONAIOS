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
	Modal,
	ModalDialog,
	FormControl,
	FormLabel,
	FormHelperText,
	Select,
	Option,
	Dropdown,
	Menu,
	MenuButton,
	MenuItem,
	Tooltip,
} from '@mui/joy';
import {
	Plus,
	Clock3,
	ClipboardList,
	X,
	Folder,
	ChevronLeft,
	Trophy,
	Repeat2,
	Edit,
	Trash2,
} from 'lucide-react';
import KronaListDivider from '@/components/krona/KronaListDivider';
import KronaSearchCreateToolbar from '@/components/krona/KronaSearchCreateToolbar';
import KronaMoreMenuButton from '@/components/krona/KronaMoreMenuButton';
import KronaTaskCheckbox from '@/components/krona/KronaTaskCheckbox';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import DashboardPerformanceWidget from '@/components/dashboard/DashboardPerformanceWidget';
import DashboardTodayProgressWidget from '@/components/dashboard/DashboardTodayProgressWidget';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { kronaAccentColorMix } from '@/lib/kronaAccent';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	kronaWidgetCardSx,
	kronaInputSx,
	kronaDeleteMenuItemProps,
	kronaPrimaryButtonSx,
	kronaPrimaryIconButtonSx,
	kronaSearchInputSx,
	kronaSecondaryIconButtonSx,
	kronaMenuSx,
	kronaModalDialogSx,
	kronaModalCloseButtonSx,
	kronaModalTitleSx,
	kronaModalFormSx,
	kronaModalFieldsSx,
	kronaModalPrimaryActionSx,
	kronaTaskPriorityStarButtonSx,
	kronaTaskRowMoreMenuButtonSx,
	kronaTaskRowActionsSx,
	kronaTimerSelectedTaskBg,
	kronaTimerSelectedTaskBorder,
	kronaTitleSx,
	kronaWidgetListItemSx,
	kronaWidgetListScrollSx,
	kronaIconTileSx,
} from '@/lib/kronaStyles';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import { useAiChat } from '@/components/ai/AiChatProvider';
import { supabase } from '@/lib/supabaseClient';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import {
	addTaskToTodayDailyChallenges,
	getTodayActiveTaskChallengeTaskIds,
	removeTaskFromTodayDailyChallenges,
} from '@/lib/challenges';
import { formatDecimalHours } from '@/lib/taskTime';
import KronaDatePickerButton from '@/components/krona/KronaDatePickerButton';
import DashboardTimerWidget from '@/components/dashboard/DashboardTimerWidget';
import DashboardRemindersWidget from '@/components/dashboard/DashboardRemindersWidget';
import {
	isDashboardTaskDone,
	useDashboardTasks,
	type DashboardTask,
} from '@/components/dashboard/useDashboardTasks';
import { DashboardPageSkeleton } from '@/components/krona/KronaPageSkeletons';
import { DashboardLayoutProvider } from '@/components/dashboard/DashboardLayoutContext';
import { DashboardMobileSecondaryWidgetHeightsProvider } from '@/components/dashboard/DashboardMobileSecondaryWidgetHeights';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import {
	DashboardDataProvider,
	useDashboardData,
} from '@/components/dashboard/DashboardDataProvider';
import { useChallengesSyncOptional } from '@/components/challenges/ChallengesSyncContext';
import DashboardOnboardingTour from '@/components/dashboard/DashboardOnboardingTour';
import VacationModeBanner from '@/components/VacationModeBanner';
import { useVacationMode } from '@/components/VacationModeContext';
import { useDashboardTasksTimerEqualHeight } from '@/components/dashboard/useDashboardTasksTimerEqualHeight';
import TaskFolderFilterButton from '@/components/tasks/TaskFolderFilterButton';
import TaskSortToggleButton from '@/components/tasks/TaskSortToggleButton';
import TaskDeleteUndoToast from '@/components/tasks/TaskDeleteUndoToast';
import TaskDailyChallengeDeleteModal from '@/components/tasks/TaskDailyChallengeDeleteModal';
import { useTaskDeleteUndo } from '@/hooks/useTaskDeleteUndo';
import { commitTaskDeleteToServer } from '@/lib/taskDeleteCommit';
import {
	notifyTaskPendingDelete,
	notifyTaskDeleteReverted,
	notifyTasksUpdated,
} from '@/lib/kronaDataEvents';
import { projectsDeepLink } from '@/lib/reminderSync';
import KronaPriorityStar from '@/components/krona/KronaPriorityStar';
import { isTaskPrioritized, setTaskPrioritized } from '@/lib/taskPriority';
import { persistSelectedTimerTask } from '@/lib/selectedTimerTask';
import {
	DEFAULT_TASK_LIST_FILTERS,
	taskMatchesListFilters,
	type TaskListFilters,
} from '@/lib/dashboardTaskSort';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import DashboardWidgetScrollArea from '@/components/dashboard/DashboardWidgetScrollArea';
import { TaskListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import {
	compareUndefinedProjectLast,
	ensureUndefinedProject,
	isUndefinedProjectName,
} from '@/lib/undefinedProject';

function greetingPrefixFromHour(hour: number) {
	if (hour < 12) return 'Morning';
	if (hour < 17) return 'Afternoon';
	return 'Evening';
}

const cardSx = kronaWidgetCardSx;

const UNASSIGNED_FOLDER_ID = '__unassigned__';
const UNDEFINED_PROJECT_OPTION = '__undefined_project__';

const DashboardTasksAndTimer = React.memo(function DashboardTasksAndTimer() {
	const { running, mode, timerStyle } = usePomodoroTimer();
	const { hasAccess } = useAiChat();
	const remindersLocked = hasAccess === false;
	const dashboard = useDashboardData();
	const { isDesktopDashboard } = useKronaLayoutMode();
	const challengesSync = useChallengesSyncOptional();
	const dailyChallengeTaskIds = React.useMemo(
		() => getTodayActiveTaskChallengeTaskIds(challengesSync?.challenges ?? []),
		[challengesSync?.challenges],
	);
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
		setTaskCompleted,
		toggleTaskPriority,
		setTaskRepeatable,
		projects,
	} = useDashboardTasks();
	const undefinedProjectId = React.useMemo(
		() =>
			projects.find((project) => isUndefinedProjectName(project.name))?.id ??
			null,
		[projects],
	);
	const [taskSearch, setTaskSearch] = React.useState('');
	const [taskListScrolled, setTaskListScrolled] = React.useState(false);
	const [taskListFilters, setTaskListFilters] = React.useState<TaskListFilters>(
		DEFAULT_TASK_LIST_FILTERS,
	);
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
	const [newTaskRepeatable, setNewTaskRepeatable] = React.useState(false);
	const [newProjectName, setNewProjectName] = React.useState('');
	const [showNewProjectInput, setShowNewProjectInput] = React.useState(false);
	const [savingTask, setSavingTask] = React.useState(false);
	const [taskFormErrors, setTaskFormErrors] = React.useState<{
		taskName?: string;
		projectName?: string;
		assignedHours?: string;
		deadline?: string;
	}>({});
	const [folderBrowseOpen, setFolderBrowseOpen] = React.useState(false);
	const [selectedFolderProjectId, setSelectedFolderProjectId] = React.useState<
		string | null
	>(null);
	const [hiddenDeletedTaskIds, setHiddenDeletedTaskIds] = React.useState<
		Set<string>
	>(() => new Set());
	const [challengeTaskDelete, setChallengeTaskDelete] =
		React.useState<DashboardTask | null>(null);
	const committedTaskDeleteIdsRef = React.useRef<Set<string>>(new Set());

	type DashboardDeleteSnapshot = {
		task: DashboardTask;
		userId: string;
		wasPrioritized: boolean;
		wasSelectedForTimer: boolean;
	};

	const {
		open: showDeleteTaskUndoToast,
		stage: stageTaskDeleteSnapshot,
		revert: handleRevertTaskDelete,
		handleClose: handleDeleteTaskToastClose,
	} = useTaskDeleteUndo<DashboardDeleteSnapshot>({
		onCommit: async (snapshot) => {
			const ok = await commitTaskDeleteToServer(
				{
					userId: snapshot.userId,
					taskId: snapshot.task.id,
					wasPrioritized: snapshot.wasPrioritized,
					wasSelectedForTimer: snapshot.wasSelectedForTimer,
				},
				committedTaskDeleteIdsRef.current,
			);
			if (!ok) {
				// Keep hidden + pending so a later refetch cannot resurrect it.
				return;
			}
			setHiddenDeletedTaskIds((prev) => {
				const next = new Set(prev);
				next.delete(snapshot.task.id);
				return next;
			});
			setSelectedTaskId((prev) => (prev === snapshot.task.id ? null : prev));
		},
		onRevert: (snapshot) => {
			committedTaskDeleteIdsRef.current.delete(snapshot.task.id);
			notifyTaskDeleteReverted(snapshot.task.id);
			setHiddenDeletedTaskIds((prev) => {
				const next = new Set(prev);
				next.delete(snapshot.task.id);
				return next;
			});
			if (snapshot.wasPrioritized) {
				setTaskPrioritized(snapshot.task.id, true);
			}
			if (snapshot.wasSelectedForTimer) {
				try {
					persistSelectedTimerTask(
						snapshot.task.id,
						snapshot.task.name,
						snapshot.task.projectId ?? null,
					);
				} catch {
					/* ignore */
				}
			}
			notifyTasksUpdated();
		},
	});

	const visibleSortedTasks = React.useMemo(
		() => sortedTasks.filter((task) => !hiddenDeletedTaskIds.has(task.id)),
		[sortedTasks, hiddenDeletedTaskIds],
	);

	const folderEntries = React.useMemo(() => {
		const search = taskSearch.trim().toLowerCase();
		const entries = projects.map((p) => {
			const projectTasks = visibleSortedTasks.filter(
				(t) => t.projectId === p.id,
			);
			return {
				id: p.id,
				name: p.name,
				taskCount: projectTasks.length,
				activeCount: projectTasks.filter((t) => !isDashboardTaskDone(t.status))
					.length,
			};
		});
		const unassignedTasks = visibleSortedTasks.filter((t) => !t.projectId);
		if (unassignedTasks.length > 0) {
			entries.push({
				id: UNASSIGNED_FOLDER_ID,
				name: 'Unassigned',
				taskCount: unassignedTasks.length,
				activeCount: unassignedTasks.filter(
					(t) => !isDashboardTaskDone(t.status),
				).length,
			});
		}
		entries.sort((a, b) => {
			const undefinedOrder = compareUndefinedProjectLast(a.name, b.name);
			if (undefinedOrder !== 0) return undefinedOrder;
			return a.name.localeCompare(b.name);
		});
		if (!search) return entries;
		return entries.filter((entry) => entry.name.toLowerCase().includes(search));
	}, [projects, visibleSortedTasks, taskSearch]);

	const scopedTasks = React.useMemo(() => {
		if (!folderBrowseOpen || selectedFolderProjectId === null) {
			return visibleSortedTasks;
		}
		if (selectedFolderProjectId === UNASSIGNED_FOLDER_ID) {
			return visibleSortedTasks.filter((t) => !t.projectId);
		}
		return visibleSortedTasks.filter(
			(t) => t.projectId === selectedFolderProjectId,
		);
	}, [folderBrowseOpen, selectedFolderProjectId, visibleSortedTasks]);

	const filteredTasks = React.useMemo(
		() =>
			scopedTasks.filter((t) => {
				if (!t.name.toLowerCase().includes(taskSearch.trim().toLowerCase())) {
					return false;
				}
				return taskMatchesListFilters(
					{
						repeatable: t.repeatable,
						prioritized: isTaskPrioritized(t.id, t.prioritized),
					},
					taskListFilters,
				);
			}),
		[scopedTasks, taskSearch, taskListFilters],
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

	const selectedFolderName = React.useMemo(() => {
		if (!selectedFolderProjectId) return null;
		if (selectedFolderProjectId === UNASSIGNED_FOLDER_ID) return 'Unassigned';
		return (
			projects.find((p) => p.id === selectedFolderProjectId)?.name ?? 'Project'
		);
	}, [projects, selectedFolderProjectId]);

	const tasksWidgetProjectLink = React.useMemo(() => {
		if (
			selectedFolderProjectId &&
			selectedFolderProjectId !== UNASSIGNED_FOLDER_ID
		) {
			return {
				href: projectsDeepLink(selectedFolderProjectId),
				navHint: 'Open in projects',
			};
		}
		return { href: '/projects' as const, navHint: undefined };
	}, [selectedFolderProjectId]);

	const handleFolderFilterToggle = () => {
		if (folderBrowseOpen) {
			setFolderBrowseOpen(false);
			setSelectedFolderProjectId(null);
			return;
		}
		setFolderBrowseOpen(true);
		setSelectedFolderProjectId(null);
	};

	const handleFolderBack = (event?: React.MouseEvent) => {
		event?.preventDefault();
		event?.stopPropagation();
		setSelectedFolderProjectId(null);
	};

	const openAddTask = () => {
		if (selectedFolderProjectId === UNASSIGNED_FOLDER_ID) {
			setNewTaskProjectId(null);
		} else if (
			selectedFolderProjectId &&
			selectedFolderProjectId !== UNASSIGNED_FOLDER_ID
		) {
			setNewTaskProjectId(selectedFolderProjectId);
		}
		setAddOpen(true);
	};

	const renderFolderRow = (entry: {
		id: string;
		name: string;
		taskCount: number;
		activeCount: number;
	}) => (
		<Box
			key={entry.id}
			onClick={() => setSelectedFolderProjectId(entry.id)}
			sx={{
				...kronaWidgetListItemSx,
				borderRadius: '18px',
				border: '1px solid var(--krona-surface-border)',
				p: 1.25,
				cursor: 'pointer',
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
				<Box sx={kronaIconTileSx}>
					<Folder size={16} aria-hidden />
				</Box>
				<Box sx={{ minWidth: 0, flex: 1 }}>
					<Typography
						level="body-sm"
						sx={{
							fontWeight: 600,
							color: 'var(--krona-text)',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}
					>
						{entry.name}
					</Typography>
					<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
						{entry.activeCount > 0
							? `${entry.activeCount} active · ${entry.taskCount} total`
							: entry.taskCount === 0
								? 'No tasks'
								: `${entry.taskCount} task${entry.taskCount === 1 ? '' : 's'}`}
					</Typography>
				</Box>
			</Box>
		</Box>
	);

	const renderTaskRow = (task: (typeof visibleSortedTasks)[number]) => {
		const isDone = isDashboardTaskDone(task.status);
		const isPrioritized = isTaskPrioritized(task.id, task.prioritized);
		const isActiveForTimer = !isDone && task.id === selectedTaskId;

		return (
			<Box
				key={task.id}
				onClick={() => {
					if (isDone) return;
					setSelectedTaskId(isActiveForTimer ? null : task.id);
				}}
				sx={{
					...kronaWidgetListItemSx,
					borderRadius: '18px',
					border: isActiveForTimer
						? kronaTimerSelectedTaskBorder
						: '1px solid var(--krona-surface-border)',
					bgcolor: isActiveForTimer
						? kronaTimerSelectedTaskBg
						: 'var(--krona-widget-bg)',
					...(isActiveForTimer
						? {
								'&::before': { bgcolor: 'transparent' },
								'&:hover': {
									borderColor: kronaAccentColorMix(36),
								},
								'&:hover::before': { bgcolor: 'transparent' },
							}
						: {}),
					p: 1.25,
					cursor: isDone ? 'default' : 'pointer',
					opacity: isDone ? 0.72 : 1,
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
					<KronaTaskCheckbox
						checked={isDone}
						onClick={(e) => e.stopPropagation()}
						onChange={() => {
							void (async () => {
								const ok = await setTaskCompleted(task.id, !isDone);
								if (ok && !isDone) showKronaSuccess('Task completed');
							})();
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
					</Box>
					<Box className="krona-task-row-actions" sx={kronaTaskRowActionsSx}>
						{!isDone ? (
							<IconButton
								size="sm"
								variant="plain"
								className="krona-task-row-action krona-task-priority-star"
								aria-label={
									isPrioritized ? 'Remove priority' : 'Mark as priority'
								}
								aria-pressed={isPrioritized}
								onMouseDown={(e) => e.preventDefault()}
								onClick={(e) => {
									e.stopPropagation();
									toggleTaskPriority(task.id);
								}}
								sx={kronaTaskPriorityStarButtonSx(isPrioritized)}
							>
								<KronaPriorityStar active={isPrioritized} size={16} />
							</IconButton>
						) : null}
						<Dropdown>
							<MenuButton
								slots={{ root: KronaMoreMenuButton }}
								slotProps={{
									root: {
										className: 'krona-task-row-action',
										sx: kronaTaskRowMoreMenuButtonSx,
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
									<Edit size={16} style={{ marginRight: 8 }} />
									Edit
								</MenuItem>
								<MenuItem
									onClick={(e) => {
										e.stopPropagation();
										void (async () => {
											const next = !Boolean(task.repeatable);
											const ok = await setTaskRepeatable(task.id, next);
											if (!ok) {
												showKronaError('Could not update repeatable setting.');
												return;
											}
											showKronaSuccess(
												next
													? 'Task set as repeatable daily.'
													: 'Task is no longer repeatable.',
											);
										})();
									}}
								>
									<Repeat2 size={16} style={{ marginRight: 8 }} />
									{task.repeatable
										? 'Remove repeatable'
										: 'Make repeatable daily'}
								</MenuItem>
								{dailyChallengeTaskIds.has(task.id) ? (
									<MenuItem
										onClick={(e) => {
											e.stopPropagation();
											void handleRemoveTaskFromDailyChallenges(task);
										}}
									>
										<Trophy size={16} style={{ marginRight: 8 }} />
										Remove from daily challenges
									</MenuItem>
								) : (
									<MenuItem
										onClick={(e) => {
											e.stopPropagation();
											void handleAddTaskToDailyChallenges(task);
										}}
									>
										<Trophy size={16} style={{ marginRight: 8 }} />
										Add to daily challenges
									</MenuItem>
								)}
								<MenuItem
									onClick={(e) => {
										e.stopPropagation();
										requestDeleteTask(task);
									}}
									{...kronaDeleteMenuItemProps}
								>
									<Trash2 size={16} style={{ marginRight: 8 }} />
									Delete
								</MenuItem>
							</Menu>
						</Dropdown>
					</Box>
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
		setNewTaskRepeatable(false);
		setNewTaskProjectId(null);
		setNewProjectName('');
		setShowNewProjectInput(false);
		setTaskFormErrors({});
	};

	const closeTaskModal = () => {
		setAddOpen(false);
		resetTaskForm();
	};

	const performDeleteTask = React.useCallback(
		(task: DashboardTask) => {
			void (async () => {
				const { data: userRes } = await supabase.auth.getUser();
				const userId = userRes.user?.id;
				if (!userId) return;

				let wasSelectedForTimer = false;
				try {
					wasSelectedForTimer =
						window.localStorage.getItem('krona:selectedTaskId') === task.id;
				} catch {
					/* ignore */
				}

				const snapshot: DashboardDeleteSnapshot = {
					task,
					userId,
					wasPrioritized: Boolean(task.prioritized),
					wasSelectedForTimer,
				};

				await stageTaskDeleteSnapshot(snapshot, () => {
					setHiddenDeletedTaskIds((prev) => new Set(prev).add(task.id));
					notifyTaskPendingDelete(task.id);
				});
			})();
		},
		[stageTaskDeleteSnapshot],
	);

	const requestDeleteTask = (task: DashboardTask) => {
		if (dailyChallengeTaskIds.has(task.id)) {
			setChallengeTaskDelete(task);
			return;
		}
		performDeleteTask(task);
	};

	const handleAddTaskToDailyChallenges = React.useCallback(
		async (task: DashboardTask) => {
			if (!task.id) {
				showKronaError(
					'Save this task first, then add it to daily challenges.',
				);
				return;
			}
			const result = await addTaskToTodayDailyChallenges(task.id);
			if (!result.ok) {
				showKronaError(result.error);
				return;
			}
			if (result.alreadyPresent) {
				showKronaSuccess('Already in today’s daily challenges.');
				return;
			}
			// Match ChallengesApp default: highlight/prioritize when added to daily challenges.
			if (!isTaskPrioritized(task.id, task.prioritized)) {
				toggleTaskPriority(task.id);
			}
			showKronaSuccess(
				result.created
					? 'Added to a new daily challenge.'
					: 'Added to today’s daily challenges.',
			);
		},
		[toggleTaskPriority],
	);

	const handleRemoveTaskFromDailyChallenges = React.useCallback(
		async (task: DashboardTask) => {
			if (!task.id) {
				showKronaError('Save this task first, then manage daily challenges.');
				return;
			}
			const ok = await removeTaskFromTodayDailyChallenges(task.id);
			if (!ok) {
				showKronaError('Could not remove this task from daily challenges.');
				return;
			}
			showKronaSuccess('Removed from today’s daily challenges.');
		},
		[],
	);

	const openEditTask = (task: (typeof visibleSortedTasks)[number]) => {
		setEditingTaskId(task.id);
		setNewTaskName(task.name);
		setNewTaskProjectId(
			task.projectId === undefinedProjectId ? null : task.projectId,
		);
		if (task.assignedSeconds && task.assignedSeconds > 0) {
			setNewTaskHasTime(true);
			setNewTaskHours(formatDecimalHours(task.assignedSeconds / 3600));
		} else {
			setNewTaskHasTime(false);
			setNewTaskHours('');
		}
		setNewTaskDeadline('');
		setNewTaskReminder(false);
		setNewTaskRepeatable(Boolean(task.repeatable));
		setAddOpen(true);
	};

	const validateTaskForm = () => {
		const errors: typeof taskFormErrors = {};
		if (!newTaskName.trim()) {
			errors.taskName = 'Task name is required.';
		}
		if (!editingTaskId && showNewProjectInput && !newProjectName.trim()) {
			errors.projectName = 'Project name is required.';
		}
		if (newTaskHasTime && !newTaskHours.trim()) {
			errors.assignedHours = 'Estimated time is required.';
		} else if (
			newTaskHasTime &&
			newTaskHours.trim() &&
			(Number(newTaskHours) <= 0 || Number.isNaN(Number(newTaskHours)))
		) {
			errors.assignedHours = 'Enter a valid number of hours.';
		}
		if (!editingTaskId && newTaskReminder && !newTaskDeadline.trim()) {
			errors.deadline = 'Deadline is required to add a reminder.';
		}
		setTaskFormErrors(errors);
		return Object.keys(errors).length === 0;
	};

	const handleSaveTask = async () => {
		if (!validateTaskForm()) return;
		setSavingTask(true);
		let projectId = newTaskProjectId;

		if (!showNewProjectInput && !projectId) {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setSavingTask(false);
				showKronaError('Could not create task. Please try again.');
				return;
			}
			projectId = await ensureUndefinedProject(user.id);
			if (!projectId) {
				setSavingTask(false);
				showKronaError('Could not create the Undefined project.');
				return;
			}
		}

		if (editingTaskId) {
			const ok = await updateTask(editingTaskId, {
				name: newTaskName,
				projectId,
				assignedHours:
					newTaskHasTime && newTaskHours.trim()
						? Number(newTaskHours) || 0
						: null,
				repeatable: newTaskRepeatable,
			});
			setSavingTask(false);
			if (ok) {
				setAddOpen(false);
				resetTaskForm();
			}
			return;
		}

		if (newProjectName.trim()) {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (user) {
				if (isUndefinedProjectName(newProjectName)) {
					projectId = await ensureUndefinedProject(user.id);
				} else {
					const { data: project } = await supabase
						.from('projects')
						.insert({
							user_id: user.id,
							name: newProjectName.trim(),
						})
						.select('id')
						.single();
					if (project?.id) projectId = project.id as string;
				}
			}
		}
		if (!projectId) {
			setSavingTask(false);
			showKronaError('Could not create the selected project.');
			return;
		}
		const deadline = newTaskDeadline
			? new Date(`${newTaskDeadline}T23:59:59`)
			: null;
		const id = await createTask({
			name: newTaskName,
			projectId,
			assignedHours:
				newTaskHasTime && newTaskHours.trim()
					? Number(newTaskHours) || 0
					: null,
			deadline,
			addToReminders: !remindersLocked && newTaskReminder && Boolean(deadline),
			repeatable: newTaskRepeatable,
		});
		setSavingTask(false);
		if (id) {
			setAddOpen(false);
			resetTaskForm();
			if (folderBrowseOpen && !selectedFolderProjectId) {
				setSelectedFolderProjectId(
					projectId ? projectId : UNASSIGNED_FOLDER_ID,
				);
			}
			showKronaSuccess('Task added.');
		} else {
			showKronaError('Could not create task. Please try again.');
		}
	};

	const tasksShellRef = React.useRef<HTMLDivElement>(null);
	const timerShellRef = React.useRef<HTMLDivElement>(null);
	const pairHeight = useDashboardTasksTimerEqualHeight(
		tasksShellRef,
		timerShellRef,
		// Re-measure when timer chrome / selected task label changes size.
		`${selectedTask?.name ?? ''}:${mode}:${running ? 1 : 0}`,
	);

	return (
		<>
			<DashboardWidgetShell
				ref={tasksShellRef}
				id="tasks"
				sx={{
					// Locked to timer content height below desktop (also set inline by the hook).
					...(pairHeight != null
						? {
								height: `${pairHeight}px`,
								minHeight: `${pairHeight}px`,
								maxHeight: `${pairHeight}px`,
							}
						: {
								height: isDesktopDashboard ? '100%' : 'auto',
								minHeight: 0,
								maxHeight: 'none',
							}),
					// Clear locked px heights on desktop so grid fill can apply.
					...(isDesktopDashboard
						? {
								height: '100%',
								minHeight: 0,
								maxHeight: 'none',
							}
						: {}),
					overflow: 'hidden',
					display: 'flex',
					flexDirection: 'column',
					flex: isDesktopDashboard ? 1 : '0 0 auto',
					alignSelf: isDesktopDashboard ? 'stretch' : 'start',
				}}
			>
				<DashboardWidgetHeader
					widgetId="tasks"
					leading={
						selectedFolderProjectId ? (
							<Tooltip title="Back to projects">
								<IconButton
									size="sm"
									aria-label="Back to projects"
									onClick={(event) => handleFolderBack(event)}
									sx={kronaSecondaryIconButtonSx}
								>
									<ChevronLeft size={18} />
								</IconButton>
							</Tooltip>
						) : undefined
					}
					title={
						selectedFolderProjectId && selectedFolderName
							? selectedFolderName
							: folderBrowseOpen
								? 'My projects'
								: 'My tasks'
					}
					href={
						selectedFolderProjectId === UNASSIGNED_FOLDER_ID
							? undefined
							: tasksWidgetProjectLink.href
					}
					navHint={tasksWidgetProjectLink.navHint}
					actions={
						<Box
							sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
						>
							{!folderBrowseOpen || selectedFolderProjectId ? (
								<TaskSortToggleButton
									sortBy={sortBy}
									onSortChange={setSortBy}
									filters={taskListFilters}
									onFiltersChange={setTaskListFilters}
								/>
							) : null}
							<TaskFolderFilterButton
								active={folderBrowseOpen}
								onToggle={handleFolderFilterToggle}
							/>
							<Tooltip title="Add task">
								<IconButton
									size="sm"
									aria-label="Add task"
									onClick={openAddTask}
									sx={kronaPrimaryIconButtonSx}
								>
									<Plus size={18} />
								</IconButton>
							</Tooltip>
						</Box>
					}
				/>
				<Box
					sx={{
						position: 'relative',
						mb: '16px',
						flexShrink: 0,
						zIndex: 1,
						// Scroll list reserves 16px top padding for row shadows — pull it
						// back fully so the visible search→task gap stays 16px.
						'& + .krona-widget-scroll': { marginTop: '-16px' },
					}}
				>
					<KronaSearchCreateToolbar
						searchPlaceholder={
							folderBrowseOpen && !selectedFolderProjectId
								? kronaPlaceholders.search.projects
								: kronaPlaceholders.search.tasks
						}
						searchValue={taskSearch}
						onSearchChange={setTaskSearch}
						sx={{
							mb: 0,
							gap: 2,
							flexShrink: 0,
						}}
					/>
					{/* Soft edge under search so list rows read beneath the toolbar. */}
					<Box
						aria-hidden
						sx={{
							position: 'absolute',
							left: 0,
							right: 0,
							bottom: -12,
							height: 12,
							pointerEvents: 'none',
							opacity: taskListScrolled ? 1 : 0.72,
							transition: 'opacity 0.2s ease',
							background:
								'linear-gradient(to bottom, color-mix(in srgb, var(--krona-surface-bg) 92%, transparent) 0%, transparent 100%)',
						}}
					/>
				</Box>
				<DashboardWidgetScrollArea
					sx={{
						...kronaWidgetListScrollSx,
						gap: 1,
						// Let wheel/touch chain to the page on short tablet views so lower
						// widgets stay reachable when the pair is height-locked.
						overscrollBehavior: 'auto',
					}}
					onScrollTopChange={(top) => setTaskListScrolled(top > 2)}
				>
					{tasksLoading ? (
						<TaskListSkeleton />
					) : folderBrowseOpen && !selectedFolderProjectId ? (
						folderEntries.length === 0 ? (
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
								<Folder
									size={48}
									strokeWidth={1.25}
									color="var(--krona-text)"
									style={{ opacity: 0.48 }}
									aria-hidden
								/>
								<Typography
									level="body-sm"
									sx={{ color: 'var(--krona-text-muted)', maxWidth: 240 }}
								>
									{projects.length === 0
										? 'No projects yet. Create one when adding a task.'
										: 'No projects match your search.'}
								</Typography>
							</Box>
						) : (
							folderEntries.map(renderFolderRow)
						)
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
							<Typography
								level="body-sm"
								sx={{ color: 'var(--krona-text-muted)', maxWidth: 240 }}
							>
								No tasks yet. Add one to track time and stay on top of your
								work.
							</Typography>
							<Button size="sm" onClick={openAddTask} sx={kronaPrimaryButtonSx}>
								Add task
							</Button>
						</Box>
					) : (
						<>
							{activeTasks.map(renderTaskRow)}
							{doneTasks.length > 0 && (
								<>
									<KronaListDivider label="Done" compact />
									{doneTasks.map(renderTaskRow)}
								</>
							)}
						</>
					)}
				</DashboardWidgetScrollArea>
			</DashboardWidgetShell>

			<Modal open={addOpen} onClose={closeTaskModal}>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						position: 'relative',
						px: { xs: '20px', sm: '24px' },
						py: '18px',
					}}
				>
					<IconButton
						size="sm"
						aria-label="Close"
						onClick={closeTaskModal}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={kronaModalTitleSx}>
						{editingTaskId ? 'Edit task' : 'New task'}
					</Typography>
					<Box
						component="form"
						onSubmit={(e) => {
							e.preventDefault();
							void handleSaveTask();
						}}
						sx={kronaModalFormSx}
					>
						<Box sx={kronaModalFieldsSx}>
							<FormControl error={Boolean(taskFormErrors.taskName)}>
								<FormLabel sx={{ color: 'var(--krona-text)' }}>
									Task name
								</FormLabel>
								<Input
									placeholder={kronaPlaceholders.dashboard.taskName}
									value={newTaskName}
									onChange={(e) => {
										setNewTaskName(e.target.value);
										if (taskFormErrors.taskName) {
											setTaskFormErrors((prev) => ({
												...prev,
												taskName: undefined,
											}));
										}
									}}
									sx={kronaInputSx}
								/>
								{taskFormErrors.taskName ? (
									<FormHelperText>{taskFormErrors.taskName}</FormHelperText>
								) : null}
							</FormControl>
							<FormControl>
								<FormLabel sx={{ color: 'var(--krona-text)' }}>
									Project
								</FormLabel>
								<Select
									value={newTaskProjectId ?? UNDEFINED_PROJECT_OPTION}
									onChange={(_, v) => {
										setNewTaskProjectId(
											v === UNDEFINED_PROJECT_OPTION ? null : String(v),
										);
										setShowNewProjectInput(false);
										setNewProjectName('');
									}}
									placeholder="Undefined"
									sx={kronaInputSx}
								>
									{projects
										.filter((project) => !isUndefinedProjectName(project.name))
										.map((project) => (
											<Option key={project.id} value={project.id}>
												{project.name}
											</Option>
										))}
									<Option value={UNDEFINED_PROJECT_OPTION}>Undefined</Option>
								</Select>
								{!editingTaskId && !showNewProjectInput ? (
									<Button
										variant="plain"
										size="sm"
										startDecorator={<Plus size={16} />}
										onClick={() => {
											setShowNewProjectInput(true);
											setNewTaskProjectId(null);
											setNewProjectName('');
										}}
										sx={{
											alignSelf: 'flex-start',
											mt: 0.75,
											px: 0,
											minHeight: 0,
											color: 'var(--krona-text-muted)',
											fontWeight: 500,
											'&:hover': {
												bgcolor: 'transparent',
												color: 'var(--krona-text)',
											},
										}}
									>
										New project
									</Button>
								) : null}
								{!editingTaskId && showNewProjectInput ? (
									<FormControl
										error={Boolean(taskFormErrors.projectName)}
										sx={{ mt: 0.75 }}
									>
										<Input
											placeholder={kronaPlaceholders.dashboard.projectName}
											value={newProjectName}
											onChange={(e) => {
												setNewProjectName(e.target.value);
												if (taskFormErrors.projectName) {
													setTaskFormErrors((prev) => ({
														...prev,
														projectName: undefined,
													}));
												}
											}}
											sx={kronaInputSx}
										/>
										{taskFormErrors.projectName ? (
											<FormHelperText>
												{taskFormErrors.projectName}
											</FormHelperText>
										) : null}
									</FormControl>
								) : null}
							</FormControl>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
								<Checkbox
									checked={newTaskHasTime}
									onChange={(e) => {
										setNewTaskHasTime(e.target.checked);
										if (!e.target.checked && taskFormErrors.assignedHours) {
											setTaskFormErrors((prev) => ({
												...prev,
												assignedHours: undefined,
											}));
										}
									}}
									sx={{ color: 'var(--krona-text)' }}
								/>
								<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
									Assign estimated time
								</Typography>
							</Box>
							{newTaskHasTime && (
								<FormControl error={Boolean(taskFormErrors.assignedHours)}>
									<FormLabel sx={{ color: 'var(--krona-text)' }}>
										Assigned time (hours)
									</FormLabel>
									<Input
										type="number"
										slotProps={{ input: { min: 0, step: 0.25 } }}
										value={newTaskHours}
										onChange={(e) => {
											setNewTaskHours(e.target.value);
											if (taskFormErrors.assignedHours) {
												setTaskFormErrors((prev) => ({
													...prev,
													assignedHours: undefined,
												}));
											}
										}}
										placeholder={kronaPlaceholders.dashboard.assignedHours}
										sx={kronaInputSx}
									/>
									{taskFormErrors.assignedHours ? (
										<FormHelperText>
											{taskFormErrors.assignedHours}
										</FormHelperText>
									) : null}
								</FormControl>
							)}
							{!editingTaskId && (
								<>
									<FormControl error={Boolean(taskFormErrors.deadline)}>
										<FormLabel sx={{ color: 'var(--krona-text)' }}>
											Deadline
										</FormLabel>
										<KronaDatePickerButton
											width="100%"
											placeholder={kronaPlaceholders.dashboard.deadline}
											value={newTaskDeadline}
											onChange={(value) => {
												setNewTaskDeadline(value);
												if (!value) {
													setNewTaskReminder(false);
												}
												if (taskFormErrors.deadline) {
													setTaskFormErrors((prev) => ({
														...prev,
														deadline: undefined,
													}));
												}
											}}
										/>
										{taskFormErrors.deadline ? (
											<FormHelperText>{taskFormErrors.deadline}</FormHelperText>
										) : null}
									</FormControl>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
										<Checkbox
											checked={newTaskReminder && !remindersLocked}
											disabled={remindersLocked || !newTaskDeadline}
											onChange={(e) => {
												if (remindersLocked) return;
												setNewTaskReminder(e.target.checked);
												if (!e.target.checked && taskFormErrors.deadline) {
													setTaskFormErrors((prev) => ({
														...prev,
														deadline: undefined,
													}));
												}
											}}
											sx={{ color: 'var(--krona-text)' }}
										/>
										<Typography
											level="body-sm"
											sx={{
												color: 'var(--krona-text)',
												display: 'inline-flex',
												alignItems: 'center',
												gap: 0.75,
											}}
										>
											Add to reminders
											{remindersLocked ? (
												<Box
													component="span"
													sx={{
														background: 'var(--krona-accent-gradient)',
														color: '#fff',
														borderRadius: '999px',
														px: 0.75,
														py: 0.1,
														fontSize: 10,
														fontWeight: 700,
														lineHeight: 1.2,
														letterSpacing: '0.02em',
													}}
												>
													Pro
												</Box>
											) : null}
										</Typography>
									</Box>
								</>
							)}
							<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
								<Checkbox
									checked={newTaskRepeatable}
									onChange={(event) =>
										setNewTaskRepeatable(event.target.checked)
									}
									sx={{ color: 'var(--krona-text)', mt: '-2px' }}
								/>
								<Box sx={{ minWidth: 0 }}>
									<Typography
										level="body-sm"
										sx={{ color: 'var(--krona-text)' }}
									>
										Repeatable daily
									</Typography>
									<Typography
										level="body-xs"
										sx={{ color: 'var(--krona-text-muted)', mt: 0.25 }}
									>
										Resets to undone each new day after you complete it.
									</Typography>
								</Box>
							</Box>
						</Box>
						<Button
							type="submit"
							fullWidth
							loading={savingTask}
							sx={{ ...kronaPrimaryButtonSx, ...kronaModalPrimaryActionSx }}
						>
							{editingTaskId ? 'Save changes' : 'Create task'}
						</Button>
					</Box>
				</ModalDialog>
			</Modal>

			<TaskDeleteUndoToast
				open={showDeleteTaskUndoToast}
				onClose={handleDeleteTaskToastClose}
				onRevert={handleRevertTaskDelete}
			/>

			<TaskDailyChallengeDeleteModal
				open={challengeTaskDelete !== null}
				taskName={challengeTaskDelete?.name ?? ''}
				onClose={() => setChallengeTaskDelete(null)}
				onConfirm={() => {
					if (!challengeTaskDelete) return;
					const task = challengeTaskDelete;
					setChallengeTaskDelete(null);
					performDeleteTask(task);
				}}
			/>

			<DashboardWidgetShell
				ref={timerShellRef}
				id="timer"
				sx={{
					// Content-sized below desktop; tasks mirrors this height.
					height: isDesktopDashboard ? '100%' : 'auto',
					minHeight: 0,
					maxHeight: 'none',
					overflow: 'hidden',
					flex: isDesktopDashboard ? 1 : '0 0 auto',
					alignSelf: isDesktopDashboard ? 'stretch' : 'start',
					display: 'flex',
					flexDirection: 'column',
				}}
			>
				<DashboardWidgetHeader
					widgetId="timer"
					title={timerStyle === 'workFree' ? 'Timer' : 'Pomodoro timer'}
					actions={
						<Tooltip title="Timer settings">
							<IconButton
								component={NextLink}
								href="/settings?tab=timer"
								size="sm"
								aria-label="Timer duration settings"
								sx={kronaSecondaryIconButtonSx}
							>
								<Clock3 size={18} />
							</IconButton>
						</Tooltip>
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

export default function DashboardHome() {
	return (
		<DashboardDataProvider>
			<DashboardHomeContent />
		</DashboardDataProvider>
	);
}

function DashboardHomeContent() {
	const dashboard = useDashboardData();
	const { active: vacationActive } = useVacationMode();
	const { isMobileNav, isTabletDashboard, isDesktopDashboard } =
		useKronaLayoutMode();
	const firstName = dashboard.firstName || 'there';
	const showPageSkeleton = dashboard.loading;
	const [greeting, setGreeting] = React.useState('Hello');

	React.useEffect(() => {
		setGreeting(greetingPrefixFromHour(new Date().getHours()));
	}, []);

	React.useEffect(() => {
		if (typeof window === 'undefined') return;
		const html = document.documentElement;
		const body = document.body;
		if (isDesktopDashboard) {
			html.style.overflow = 'hidden';
			body.style.overflow = 'hidden';
		} else {
			html.style.overflow = '';
			body.style.overflow = '';
		}
		return () => {
			html.style.overflow = '';
			body.style.overflow = '';
		};
	}, [isDesktopDashboard]);

	const gridColumns = isDesktopDashboard
		? 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)'
		: isTabletDashboard
			? 'repeat(2, minmax(0, 1fr))'
			: '1fr';

	return (
		<Box
			sx={{
				position: 'relative',
				height: isDesktopDashboard ? '100%' : 'auto',
				maxHeight: isDesktopDashboard ? '100%' : 'none',
				minHeight: isDesktopDashboard ? 0 : 'auto',
				overflow: isDesktopDashboard ? 'hidden' : 'visible',
				// `clip` (not `hidden`) so the vertical axis stays `visible` instead of
				// computing to `auto` and trapping page scroll on tablet viewports.
				overflowX: isDesktopDashboard ? 'hidden' : 'clip',
				color: 'var(--krona-text)',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Background />
			<Top showLogo greetingLabel={`${greeting}, ${firstName}!`} />

			<Box
				sx={{
					pt: 'calc(var(--krona-top-height, 60px) + 24px)',
					pb: isMobileNav
						? 'calc(var(--krona-mobile-tab-height, 81px) + env(safe-area-inset-bottom, 0px) + 16px)'
						: 3,
					px: isMobileNav ? '16px' : 3,
					width: '100%',
					boxSizing: 'border-box',
					flex: isDesktopDashboard ? 1 : '0 0 auto',
					minHeight: isDesktopDashboard ? 0 : 'auto',
					display: 'flex',
					flexDirection: 'column',
					overflow: isDesktopDashboard ? 'hidden' : 'visible',
					overflowX: isDesktopDashboard ? 'hidden' : 'clip',
					position: 'relative',
					zIndex: 1,
				}}
			>
				{vacationActive ? <VacationModeBanner /> : null}
				<Box
					aria-busy={showPageSkeleton}
					aria-label={showPageSkeleton ? 'Loading dashboard' : undefined}
					sx={{
						display: 'grid',
						gap: '24px',
						width: '100%',
						flex: isDesktopDashboard ? '1 1 0' : '0 0 auto',
						minHeight: isDesktopDashboard ? 0 : 'auto',
						maxHeight: isDesktopDashboard ? '100%' : 'none',
						// Never `overflowX: hidden` here — with overflowY:visible it
						// computes to auto and traps scroll on short tablet viewports.
						// `clip` contains widget bleed without becoming a scroll port.
						overflow: isDesktopDashboard ? 'hidden' : 'visible',
						overflowX: isDesktopDashboard ? 'hidden' : 'clip',
						gridTemplateColumns: gridColumns,
						gridTemplateRows: isDesktopDashboard
							? 'repeat(3, minmax(0, 1fr))'
							: 'none',
					}}
				>
					{showPageSkeleton ? (
						<DashboardPageSkeleton />
					) : (
						<DashboardLayoutProvider>
							<DashboardMobileSecondaryWidgetHeightsProvider>
								<DashboardTasksAndTimer />
								<DashboardRemindersWidget />
								<DashboardTodayProgressWidget />
								<DashboardPerformanceWidget />
							</DashboardMobileSecondaryWidgetHeightsProvider>
						</DashboardLayoutProvider>
					)}
				</Box>
			</Box>

			<React.Suspense fallback={null}>
				<DashboardOnboardingTour />
			</React.Suspense>
		</Box>
	);
}
