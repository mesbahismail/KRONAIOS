'use client';

import * as React from 'react';
import NextLink from 'next/link';
import {
	Box,
	Button,
	Checkbox,
	Dropdown,
	FormControl,
	FormHelperText,
	FormLabel,
	IconButton,
	Input,
	LinearProgress,
	List,
	ListItemButton,
	Menu,
	MenuButton,
	MenuItem,
	Modal,
	ModalDialog,
	Option,
	Select,
	Sheet,
	Typography,
} from '@mui/joy';
import {
	Check,
	Clock,
	Coffee,
	Edit,
	ListChecks,
	Lock,
	Plus,
	Trash2,
	Trophy,
	X,
	ArrowUpRight,
} from 'lucide-react';
import dayjs from 'dayjs';
import KronaMoreMenuButton from '@/components/krona/KronaMoreMenuButton';
import KronaSwitch from '@/components/krona/KronaSwitch';
import KronaTaskCheckbox from '@/components/krona/KronaTaskCheckbox';
import VacationModeBanner from '@/components/VacationModeBanner';
import { useVacationMode } from '@/components/VacationModeContext';
import ChallengesPageSkeleton from '@/components/challenges/ChallengesPageSkeleton';
import { useChallengesSync } from '@/components/challenges/ChallengesSyncContext';
import {
	CHALLENGE_GIFTS,
	challengeGiftRewardTitle,
	customRewardGiftKey,
	customRewardNameFromKey,
	isCustomRewardGiftKey,
	resolveRewardDisplay,
	TROPHY_REWARD_IMAGE,
} from '@/lib/challengeGifts';
import { playChallengeCompleteSound } from '@/lib/challengeCompleteSound';
import {
	allTodayGoalsCompleted,
	canAddChallengeToday,
	challengeGoalStatusLabel,
	challengeGoalTitle,
	challengeProgressLabel,
	challengeProgressPercent,
	createDailyChallenge,
	DAILY_CHALLENGE_DESCRIPTION,
	DAILY_CHALLENGE_TITLE,
	deleteDailyChallenge,
	FOCUS_CHALLENGE_LIMIT_ERROR,
	REST_CHALLENGE_LIMIT_ERROR,
	TASKS_CHALLENGE_LIMIT_ERROR,
	TASKS_CHALLENGE_REPEATABLE_ONLY_ERROR,
	getTodayChallenges,
	hasFocusChallengeToday,
	hasRestChallengeToday,
	hasTasksChallengeToday,
	isTimeChallenge,
	MAX_DAILY_CHALLENGES,
	syncDailyChallengeProgress,
	todayRewardGiftKey,
	updateDailyChallenge,
	updateTodayRewardGift,
	type ChallengeType,
	type DailyChallenge,
} from '@/lib/challenges';
import {
	notifyChallengesSyncNow,
	notifyChallengesUpdated,
	notifyTaskStatusChanged,
	notifyTasksUpdated,
} from '@/lib/kronaDataEvents';
import { persistTaskCompletion } from '@/lib/persistTaskCompletion';
import { taskDeepLink } from '@/lib/reminderSync';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import { setTaskPrioritized } from '@/lib/taskPriority';
import { supabase } from '@/lib/supabaseClient';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	kronaDropdownControlSx,
	kronaDropdownSurfaceSx,
	kronaInputSx,
	kronaDeleteButtonSx,
	kronaDeleteMenuItemProps,
	kronaMenuItemSx,
	kronaMenuSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	kronaTabBarSx,
	kronaTabButtonSx,
	kronaTitleSx,
	kronaWidgetCardSx,
	kronaWidgetListItemSx,
	kronaWidgetNavHintRevealSx,
	kronaWidgetNavHintSx,
} from '@/lib/kronaStyles';

const CHALLENGE_MODAL_Z_INDEX = 1400;
const CHALLENGE_SAVE_TIMEOUT_MS = 15_000;

/**
 * Trailing space inside the scroll areas, so the last card clears the mobile
 * tab bar without leaving dead padding the content stops short of.
 */
const CHALLENGES_SCROLL_END_SPACE = {
	xs: 'calc(var(--krona-mobile-tab-height) + env(safe-area-inset-bottom, 0px) + 16px)',
	md: 'var(--krona-nav-gap)',
};

async function withChallengeSaveTimeout<T>(
	promise: Promise<T>,
	actionLabel: string,
): Promise<T> {
	return Promise.race([
		promise,
		new Promise<T>((_, reject) => {
			setTimeout(() => {
				reject(
					new Error(
						`${actionLabel} timed out. Check your connection and try again.`,
					),
				);
			}, CHALLENGE_SAVE_TIMEOUT_MS);
		}),
	]);
}
const CHALLENGE_SELECT_LISTBOX_Z_INDEX = 1600;

const challengeTaskListboxSx = {
	...kronaDropdownSurfaceSx,
	zIndex: CHALLENGE_SELECT_LISTBOX_Z_INDEX,
	maxHeight: 'min(50vh, 360px)',
	overflow: 'auto',
} as const;

const challengeSelectSlotProps = {
	listbox: {
		sx: challengeTaskListboxSx,
		modifiers: [{ name: 'offset', options: { offset: [0, 8] } }],
	},
	button: {
		sx: { zIndex: 1 },
	},
};

const goalTypeOptions: { value: ChallengeType; label: string }[] = [
	{ value: 'focus_minutes', label: 'Focus / work time (hours)' },
	{ value: 'rest_minutes', label: 'Rest time (hours)' },
	{ value: 'tasks', label: 'Complete tasks' },
];

const emptyFocusHours = 4;
const emptyRestHours = 1;

function taskOptionLabel(task: TaskOption): string {
	const base = task.projectName
		? `${task.projectName} · ${task.name}`
		: task.name;
	return task.isDone ? `${base} (done)` : base;
}

type TaskOption = {
	id: string;
	name: string;
	projectId: string | null;
	projectName: string | null;
	isDone: boolean;
	createdAt: string;
	repeatable: boolean;
};

function taskMatchesQuery(task: TaskOption, query: string): boolean {
	const q = query.trim().toLowerCase();
	if (!q) return true;
	const label = taskOptionLabel(task).toLowerCase();
	return (
		label.includes(q) ||
		task.name.toLowerCase().includes(q) ||
		(task.projectName?.toLowerCase().includes(q) ?? false)
	);
}

const emptyForm = {
	challenge_type: 'focus_minutes' as ChallengeType,
	target_value: emptyFocusHours * 60,
	task_ids: [] as string[],
	repeat_daily: false,
};

const emptyTasksTarget = 3;

type ChallengeForm = typeof emptyForm;

function challengeToForm(challenge: DailyChallenge): ChallengeForm {
	return {
		challenge_type: challenge.challenge_type,
		target_value: challenge.target_value,
		task_ids: challenge.task_ids,
		repeat_daily: challenge.repeat_daily,
	};
}

export default function ChallengesApp() {
	const { challenges, loading } = useChallengesSync();
	const { active: vacationActive } = useVacationMode();
	const [tasks, setTasks] = React.useState<TaskOption[]>([]);
	const [tasksLoading, setTasksLoading] = React.useState(false);
	const [modalOpen, setModalOpen] = React.useState(false);
	const [rewardModalOpen, setRewardModalOpen] = React.useState(false);
	const [deleteGoalPending, setDeleteGoalPending] =
		React.useState<DailyChallenge | null>(null);
	const [rewardGiftKey, setRewardGiftKey] = React.useState(
		CHALLENGE_GIFTS[0]?.key ?? 'coffee',
	);
	const [customRewardName, setCustomRewardName] = React.useState('');
	const [rewardPickerTab, setRewardPickerTab] = React.useState<
		'preset' | 'custom'
	>('preset');
	const [rewardFormError, setRewardFormError] = React.useState<string | null>(
		null,
	);
	const [savingReward, setSavingReward] = React.useState(false);
	const prevGoalsWonRef = React.useRef<boolean | null>(null);
	const [highlightChallengeId, setHighlightChallengeId] = React.useState<
		string | null
	>(null);
	const challengesFocusAppliedRef = React.useRef(false);
	const challengeHighlightTimeoutRef = React.useRef<number | null>(null);
	const [editingChallenge, setEditingChallenge] =
		React.useState<DailyChallenge | null>(null);
	const [form, setForm] = React.useState(emptyForm);
	/** Keeps the typed work-time goal while the user looks at other types. */
	const lastFocusMinutesRef = React.useRef(emptyFocusHours * 60);
	/** Keeps the typed rest-time goal while the user looks at other types. */
	const lastRestMinutesRef = React.useRef(emptyRestHours * 60);
	const [formError, setFormError] = React.useState<string | null>(null);
	const [saving, setSaving] = React.useState(false);
	const [taskPickerSearch, setTaskPickerSearch] = React.useState('');
	const [taskSearchOpen, setTaskSearchOpen] = React.useState(false);
	const [prioritizeSelectedTasks, setPrioritizeSelectedTasks] =
		React.useState(true);
	const taskSearchRef = React.useRef<HTMLDivElement>(null);

	const loadTasksForPicker = React.useCallback(async () => {
		setTasksLoading(true);
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setTasks([]);
				return;
			}

			const { data, error } = await supabase
				.from('tasks')
				.select(
					'id, name, status, project_id, created_at, repeatable, projects(name)',
				)
				.eq('user_id', user.id)
				.order('created_at', { ascending: false });

			if (error) {
				console.warn('[challenges] task picker load failed', error.message);
				return;
			}

			const next = (data ?? []).map((row) => ({
				id: row.id,
				name: row.name,
				projectId: row.project_id ?? null,
				projectName:
					row.projects &&
					typeof row.projects === 'object' &&
					'name' in row.projects
						? String((row.projects as { name: string }).name)
						: null,
				isDone: row.status === 'done',
				createdAt: String(row.created_at ?? ''),
				repeatable: Boolean(row.repeatable),
			}));

			setTasks(next);
		} finally {
			setTasksLoading(false);
		}
	}, []);

	React.useEffect(() => {
		void loadTasksForPicker();
	}, [loadTasksForPicker]);

	React.useEffect(() => {
		if (!modalOpen) return;
		void loadTasksForPicker();
	}, [modalOpen, loadTasksForPicker]);

	React.useEffect(() => {
		const onTasksUpdated = () => {
			void loadTasksForPicker();
		};
		window.addEventListener('krona:tasks-updated', onTasksUpdated);
		return () =>
			window.removeEventListener('krona:tasks-updated', onTasksUpdated);
	}, [loadTasksForPicker]);

	React.useEffect(() => {
		if (!taskSearchOpen) return;
		const onPointerDown = (event: MouseEvent) => {
			if (!taskSearchRef.current?.contains(event.target as Node)) {
				setTaskSearchOpen(false);
			}
		};
		document.addEventListener('mousedown', onPointerDown);
		return () => document.removeEventListener('mousedown', onPointerDown);
	}, [taskSearchOpen]);

	const todayKey = dayjs().format('YYYY-MM-DD');
	const todayChallenges = getTodayChallenges(challenges, todayKey);
	const canAddGoal = canAddChallengeToday(challenges, todayKey);
	const hasTodayGoals = todayChallenges.length > 0;
	const focusGoalBlocked = hasFocusChallengeToday(
		challenges,
		todayKey,
		editingChallenge?.id,
	);
	const restGoalBlocked = hasRestChallengeToday(
		challenges,
		todayKey,
		editingChallenge?.id,
	);
	const tasksGoalBlocked = hasTasksChallengeToday(
		challenges,
		todayKey,
		editingChallenge?.id,
	);
	const availableGoalTypeOptions = goalTypeOptions.filter((option) => {
		if (option.value === 'focus_minutes' && focusGoalBlocked) return false;
		if (option.value === 'rest_minutes' && restGoalBlocked) return false;
		if (option.value === 'tasks' && tasksGoalBlocked) return false;
		return true;
	});
	const isEmptyToday = !loading && !hasTodayGoals;
	const isEditing = editingChallenge !== null;
	const persistedRewardKey = todayRewardGiftKey(challenges, todayKey);
	const rewardDisplay = resolveRewardDisplay(persistedRewardKey);
	const hasRewardSelected = Boolean(rewardDisplay);
	const goalsWon = allTodayGoalsCompleted(challenges, todayKey);
	const goalTypeLabel =
		goalTypeOptions.find((o) => o.value === form.challenge_type)?.label ??
		'Select goal type';

	// Consume a `krona:challenges-focus` deep link from the AI chat (or
	// elsewhere) at most once per mount — read it, clear it immediately, and
	// never retry so a missing/stale id can't cause an infinite loop.
	React.useEffect(() => {
		if (loading || challengesFocusAppliedRef.current) return;

		let pending: { challengeId?: string } | null = null;
		try {
			const raw = sessionStorage.getItem('krona:challenges-focus');
			if (raw) {
				sessionStorage.removeItem('krona:challenges-focus');
				pending = JSON.parse(raw) as { challengeId?: string };
			}
		} catch {
			/* ignore */
		}

		challengesFocusAppliedRef.current = true;
		const challengeId = pending?.challengeId;
		if (!challengeId) return;

		const match = todayChallenges.find((c) => c.id === challengeId);
		if (!match) return;

		if (challengeHighlightTimeoutRef.current !== null) {
			window.clearTimeout(challengeHighlightTimeoutRef.current);
		}
		setHighlightChallengeId(challengeId);
		challengeHighlightTimeoutRef.current = window.setTimeout(() => {
			setHighlightChallengeId(null);
			challengeHighlightTimeoutRef.current = null;
		}, 4000);
		window.requestAnimationFrame(() => {
			document
				.getElementById(`challenge-${challengeId}`)
				?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		});
	}, [loading, todayChallenges]);

	React.useEffect(
		() => () => {
			if (challengeHighlightTimeoutRef.current !== null) {
				window.clearTimeout(challengeHighlightTimeoutRef.current);
			}
		},
		[],
	);

	const openRewardModal = React.useCallback(() => {
		setRewardFormError(null);
		if (persistedRewardKey && isCustomRewardGiftKey(persistedRewardKey)) {
			setRewardPickerTab('custom');
			setCustomRewardName(customRewardNameFromKey(persistedRewardKey) ?? '');
		} else {
			setRewardPickerTab('preset');
			setRewardGiftKey(
				persistedRewardKey ?? CHALLENGE_GIFTS[0]?.key ?? 'coffee',
			);
			setCustomRewardName('');
		}
		setRewardModalOpen(true);
	}, [persistedRewardKey]);

	React.useEffect(() => {
		if (
			(hasTodayGoals && !hasRewardSelected) ||
			(goalsWon && !hasRewardSelected)
		) {
			openRewardModal();
		}
	}, [hasTodayGoals, hasRewardSelected, goalsWon, openRewardModal]);

	React.useEffect(() => {
		if (loading) return;
		if (prevGoalsWonRef.current === null) {
			prevGoalsWonRef.current = goalsWon;
			return;
		}
		if (!prevGoalsWonRef.current && goalsWon) {
			playChallengeCompleteSound();
			if (hasRewardSelected && rewardDisplay) {
				showKronaSuccess(`You earned your reward: ${rewardDisplay.title}!`, {
					duration: 6000,
				});
			} else {
				showKronaSuccess(
					'All goals completed! Pick your reward to celebrate.',
					{
						duration: 6000,
					},
				);
			}
		}
		prevGoalsWonRef.current = goalsWon;
	}, [goalsWon, loading, hasRewardSelected, rewardDisplay]);

	const resetForm = () => {
		setForm(emptyForm);
		lastFocusMinutesRef.current = emptyFocusHours * 60;
		lastRestMinutesRef.current = emptyRestHours * 60;
		setFormError(null);
		setTaskPickerSearch('');
		setTaskSearchOpen(false);
		setPrioritizeSelectedTasks(true);
		setEditingChallenge(null);
	};

	const handleSave = async () => {
		if (saving) return;
		if (form.challenge_type === 'tasks' && form.task_ids.length === 0) {
			setFormError('Pick at least one daily task, or switch to focus or rest time.');
			return;
		}
		if (form.challenge_type === 'tasks') {
			const previousIds = new Set(
				isEditing && editingChallenge?.challenge_type === 'tasks'
					? editingChallenge.task_ids
					: [],
			);
			const newlyAdded = form.task_ids.filter((id) => !previousIds.has(id));
			const byId = new Map(tasks.map((task) => [task.id, task]));
			const hasNonDaily = newlyAdded.some((id) => {
				const task = byId.get(id);
				return !task || !task.repeatable;
			});
			if (hasNonDaily) {
				setFormError(TASKS_CHALLENGE_REPEATABLE_ONLY_ERROR);
				return;
			}
		}
		if (form.challenge_type === 'focus_minutes' && focusGoalBlocked) {
			setFormError(FOCUS_CHALLENGE_LIMIT_ERROR);
			return;
		}
		if (form.challenge_type === 'rest_minutes' && restGoalBlocked) {
			setFormError(REST_CHALLENGE_LIMIT_ERROR);
			return;
		}
		if (form.challenge_type === 'tasks' && tasksGoalBlocked) {
			setFormError(TASKS_CHALLENGE_LIMIT_ERROR);
			return;
		}

		setSaving(true);
		setFormError(null);
		try {
			const savedTaskIds = form.challenge_type === 'tasks' ? form.task_ids : [];

			const basePayload = {
				challenge_type: form.challenge_type,
				target_value:
					form.challenge_type === 'tasks' && form.task_ids.length > 0
						? form.task_ids.length
						: form.target_value,
				task_ids: form.challenge_type === 'tasks' ? form.task_ids : [],
				repeat_daily:
					form.challenge_type === 'focus_minutes' ||
					form.challenge_type === 'rest_minutes'
						? form.repeat_daily
						: false,
			};

			const result = isEditing
				? await withChallengeSaveTimeout(
						updateDailyChallenge(editingChallenge!.id, basePayload),
						'Saving your goal',
					)
				: await withChallengeSaveTimeout(
						createDailyChallenge(basePayload),
						'Adding your goal',
					);

			if (!result.ok) {
				setFormError(result.error);
				return;
			}

			if (isEditing) {
				await syncDailyChallengeProgress(todayKey);
			}

			if (prioritizeSelectedTasks && savedTaskIds.length > 0) {
				for (const taskId of savedTaskIds) {
					setTaskPrioritized(taskId, true);
				}

				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (user) {
					const { error } = await supabase
						.from('tasks')
						.update({ prioritized: true })
						.eq('user_id', user.id)
						.in('id', savedTaskIds);
					if (error) {
						console.warn('[challenges] prioritize tasks failed', error.message);
					}
				}
				notifyTasksUpdated();
			}

			notifyChallengesUpdated();
			setModalOpen(false);
			resetForm();
			showKronaSuccess(isEditing ? 'Goal updated.' : 'Goal added.');
		} catch (error) {
			console.warn('[challenges] save failed', error);
			setFormError(
				error instanceof Error
					? error.message
					: 'Could not save your goal. Please try again.',
			);
		} finally {
			setSaving(false);
		}
	};

	const saveRewardKey = async (giftKey: string) => {
		if (savingReward) return false;
		setSavingReward(true);
		setRewardFormError(null);
		try {
			const ok = await updateTodayRewardGift(giftKey, todayKey);
			if (!ok) {
				setRewardFormError('Could not save your reward.');
				return false;
			}
			notifyChallengesUpdated();
			setRewardModalOpen(false);
			showKronaSuccess('Reward saved.');
			return true;
		} catch (error) {
			console.warn('[challenges] reward save failed', error);
			setRewardFormError('Could not save your reward.');
			return false;
		} finally {
			setSavingReward(false);
		}
	};

	const handleSelectPresetReward = async (giftKey: string) => {
		setRewardGiftKey(giftKey);
		await saveRewardKey(giftKey);
	};

	const handleSaveCustomReward = async () => {
		const name = customRewardName.trim();
		if (!name) {
			setRewardFormError('Enter a name for your reward.');
			return;
		}
		await saveRewardKey(customRewardGiftKey(name));
	};

	const handleDeleteGoal = async (challenge: DailyChallenge) => {
		setSaving(true);
		setFormError(null);
		try {
			const ok = await deleteDailyChallenge(challenge);
			if (!ok) {
				setFormError('Could not delete this goal.');
				return;
			}
			notifyChallengesUpdated();
			setDeleteGoalPending(null);
			setModalOpen(false);
			resetForm();
			showKronaSuccess(
				challenge.repeat_daily
					? 'Goal deleted. Daily repeat cancelled.'
					: 'Goal deleted.',
			);
		} catch (error) {
			console.warn('[challenges] delete failed', error);
			setFormError('Could not delete this goal.');
		} finally {
			setSaving(false);
		}
	};

	const closeDeleteGoalModal = () => {
		if (saving) return;
		setDeleteGoalPending(null);
	};

	const taskById = React.useMemo(
		() => new Map(tasks.map((task) => [task.id, task] as const)),
		[tasks],
	);

	const handleChallengeTaskCompletion = React.useCallback(
		async (task: TaskOption, completed: boolean) => {
			const previousDone = task.isDone;
			setTasks((current) =>
				current.map((item) =>
					item.id === task.id ? { ...item, isDone: completed } : item,
				),
			);

			const result = await persistTaskCompletion({
				taskId: task.id,
				completed,
			});

			if (!result.ok) {
				setTasks((current) =>
					current.map((item) =>
						item.id === task.id ? { ...item, isDone: previousDone } : item,
					),
				);
				showKronaError(
					result.error === 'not_signed_in'
						? 'Sign in to update this task.'
						: 'Could not update this task.',
				);
				return;
			}

			// Broadcast so Projects, Dashboard, timer, etc. move the task immediately.
			notifyTaskStatusChanged(task.id, result.status);
			notifyTasksUpdated();
			notifyChallengesSyncNow();
			await syncDailyChallengeProgress(todayKey);
			notifyChallengesUpdated();
		},
		[todayKey],
	);

	const renderGoalCard = (challenge: DailyChallenge) => {
		const completed = challenge.status === 'completed';
		const GoalIcon =
			challenge.challenge_type === 'tasks'
				? ListChecks
				: challenge.challenge_type === 'rest_minutes'
					? Coffee
					: Clock;
		const progressPct = challengeProgressPercent(challenge);

		const highlighted = challenge.id === highlightChallengeId;
		return (
			<Sheet
				key={challenge.id}
				id={`challenge-${challenge.id}`}
				sx={{
					...kronaWidgetCardSx,
					position: 'relative',
					p: 2,
					height: 'auto',
					...(highlighted
						? {
								borderColor: 'rgba(96, 97, 243, 0.6)',
								boxShadow: 'inset 0 0 0 2px rgba(96, 97, 243, 0.35)',
							}
						: null),
				}}
			>
				<Box
					sx={{
						position: 'absolute',
						top: 8,
						right: 8,
						zIndex: 1,
					}}
				>
					{completed ? (
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 32,
								height: 32,
								color: '#fbbf24',
							}}
							aria-label="Goal completed"
						>
							<Trophy size={18} />
						</Box>
					) : (
						<Dropdown>
							<MenuButton
								slots={{ root: KronaMoreMenuButton }}
								slotProps={{
									root: {
										'aria-label': 'Goal options',
									},
								}}
							/>
							<Menu
								placement="bottom-end"
								sx={{ ...kronaMenuSx, zIndex: 1500 }}
							>
								<MenuItem onClick={() => openEdit(challenge)}>
									<Edit size={16} style={{ marginRight: 8 }} />
									Edit
								</MenuItem>
								<MenuItem
									onClick={() => setDeleteGoalPending(challenge)}
									{...kronaDeleteMenuItemProps}
								>
									<Trash2 size={16} style={{ marginRight: 8 }} />
									Delete
								</MenuItem>
							</Menu>
						</Dropdown>
					)}
				</Box>

				<Box
					sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, pr: 4 }}
				>
					<Box
						sx={{
							width: 40,
							height: 40,
							borderRadius: '12px',
							bgcolor: 'var(--krona-progress-track)',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
						}}
					>
						<GoalIcon size={20} color="var(--krona-text)" aria-hidden />
					</Box>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography
							level="title-sm"
							sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
						>
							{challengeGoalTitle(challenge)}
						</Typography>
						<Typography
							level="body-sm"
							sx={{
								color: completed ? '#4ade80' : '#5eb3ff',
								mt: 0.35,
								fontWeight: 600,
							}}
						>
							{challengeGoalStatusLabel(challenge)}
						</Typography>
					</Box>
				</Box>

				{isTimeChallenge(challenge) ? (
					<Box sx={{ mt: 1.25 }}>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 1,
								mb: 0.5,
							}}
						>
							<Typography
								level="body-xs"
								sx={{ color: 'var(--krona-text-muted)' }}
							>
								{challengeProgressLabel(challenge)}
							</Typography>
							<Typography
								level="body-xs"
								sx={{
									color: 'var(--krona-text)',
									fontWeight: 700,
									flexShrink: 0,
								}}
							>
								{progressPct}%
							</Typography>
						</Box>
						<LinearProgress
							determinate
							value={progressPct}
							sx={{
								'--LinearProgress-radius': '999px',
								'--LinearProgress-thickness': '8px',
								bgcolor: 'var(--krona-progress-track)',
								'& .MuiLinearProgress-bar': {
									background: completed
										? 'linear-gradient(90deg, #4ade80, #86efac)'
										: 'var(--krona-accent-gradient)',
								},
							}}
						/>
					</Box>
				) : null}

				{challenge.challenge_type === 'tasks' &&
				challenge.task_ids.length > 0 ? (
					<Box
						className="krona-widget-scroll"
						sx={{
							mt: 1.25,
							mx: -2,
							mb: -2,
							px: 2,
							pt: 0,
							pb: 2,
							maxHeight: 'min(52vh, 420px)',
							overflowY: 'auto',
							overflowX: 'hidden',
							overscrollBehavior: 'contain',
							WebkitOverflowScrolling: 'touch',
							display: 'flex',
							flexDirection: 'column',
							gap: 0.75,
						}}
					>
						{challenge.task_ids.map((taskId) => {
							const task = taskById.get(taskId);
							if (!task) return null;
							const href = taskDeepLink(task.projectId, task.id);
							const label = task.projectName
								? `${task.projectName} · ${task.name}`
								: task.name;

							return (
								<Box
									key={taskId}
									sx={{
										...kronaWidgetListItemSx,
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										p: 1.25,
										...(href
											? {
													'&:hover .krona-challenge-task-nav-hint, &:focus-within .krona-challenge-task-nav-hint':
														kronaWidgetNavHintRevealSx,
												}
											: {}),
									}}
								>
									{/* Checkbox must stay outside any link — nested <button> in <a> races navigation vs DB write. */}
									<Box
										component="span"
										sx={{ display: 'inline-flex', flexShrink: 0 }}
										onMouseDown={(event) => {
											event.preventDefault();
											event.stopPropagation();
										}}
										onClick={(event) => event.stopPropagation()}
									>
										<KronaTaskCheckbox
											checked={task.isDone}
											aria-label={
												task.isDone
													? `Mark ${task.name} incomplete`
													: `Mark ${task.name} complete`
											}
											onClick={(event) => {
												event.preventDefault();
												event.stopPropagation();
												void handleChallengeTaskCompletion(task, !task.isDone);
											}}
											sx={{
												width: 22,
												height: 22,
												minWidth: 22,
												minHeight: 22,
												borderRadius: '6px',
											}}
										/>
									</Box>
									{href ? (
										<Box
											component={NextLink}
											href={href}
											sx={{
												display: 'flex',
												alignItems: 'center',
												gap: 1,
												flex: 1,
												minWidth: 0,
												textDecoration: 'none',
												color: 'inherit',
												cursor: 'pointer',
											}}
										>
											<Typography
												level="body-sm"
												sx={{
													flex: 1,
													minWidth: 0,
													color: task.isDone
														? 'var(--krona-text-muted)'
														: 'var(--krona-text)',
													fontWeight: 600,
													textDecoration: task.isDone ? 'line-through' : 'none',
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												}}
											>
												{label}
											</Typography>
											<Box
												className="krona-challenge-task-nav-hint"
												sx={kronaWidgetNavHintSx}
											>
												<Typography
													level="body-xs"
													className="krona-widget-nav-hint-label"
												>
													Go to task
												</Typography>
												<ArrowUpRight
													className="krona-widget-nav-arrow"
													size={16}
													aria-hidden
												/>
											</Box>
										</Box>
									) : (
										<Typography
											level="body-sm"
											sx={{
												flex: 1,
												minWidth: 0,
												color: task.isDone
													? 'var(--krona-text-muted)'
													: 'var(--krona-text)',
												fontWeight: 600,
												textDecoration: task.isDone ? 'line-through' : 'none',
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
											}}
										>
											{label}
										</Typography>
									)}
								</Box>
							);
						})}
					</Box>
				) : null}
			</Sheet>
		);
	};

	const openCreate = () => {
		if (!canAddGoal) return;
		resetForm();
		const firstAvailable = availableGoalTypeOptions[0]?.value ?? 'focus_minutes';
		setForm({
			...emptyForm,
			challenge_type: firstAvailable,
			target_value:
				firstAvailable === 'focus_minutes'
					? emptyFocusHours * 60
					: firstAvailable === 'rest_minutes'
						? emptyRestHours * 60
						: emptyTasksTarget,
		});
		setTaskPickerSearch('');
		setModalOpen(true);
	};

	const openEdit = (challenge: DailyChallenge) => {
		const nextForm = challengeToForm(challenge);
		setEditingChallenge(challenge);
		setForm(nextForm);
		lastFocusMinutesRef.current =
			nextForm.challenge_type === 'focus_minutes'
				? nextForm.target_value
				: emptyFocusHours * 60;
		lastRestMinutesRef.current =
			nextForm.challenge_type === 'rest_minutes'
				? nextForm.target_value
				: emptyRestHours * 60;
		setFormError(null);
		setTaskPickerSearch('');
		setPrioritizeSelectedTasks(true);
		setModalOpen(true);
	};

	const closeModal = () => {
		setModalOpen(false);
		resetForm();
	};

	const filteredTasksForPicker = React.useMemo(() => {
		const selectedIds = new Set(form.task_ids);
		return tasks.filter((task) => {
			if (selectedIds.has(task.id)) return true;
			if (task.isDone || !task.repeatable) return false;
			return true;
		});
	}, [tasks, form.task_ids]);

	const searchTaskMatches = React.useMemo(() => {
		const query = taskPickerSearch.trim();
		if (!query) return [];
		return tasks.filter(
			(task) =>
				!task.isDone && task.repeatable && taskMatchesQuery(task, query),
		);
	}, [tasks, taskPickerSearch]);

	const hasDailyTasksForPicker = React.useMemo(
		() => tasks.some((task) => task.repeatable && !task.isDone),
		[tasks],
	);

	const toggleTaskInForm = React.useCallback((taskId: string) => {
		setForm((prev) => {
			const task_ids = prev.task_ids.includes(taskId)
				? prev.task_ids.filter((id) => id !== taskId)
				: [...prev.task_ids, taskId];
			return {
				...prev,
				task_ids,
				target_value:
					prev.challenge_type === 'tasks' && task_ids.length > 0
						? task_ids.length
						: prev.target_value,
			};
		});
	}, []);

	const renderTaskPickerRow = (task: TaskOption, checked: boolean) => (
		<>
			<Box
				aria-hidden
				sx={{
					width: 18,
					height: 18,
					flexShrink: 0,
					borderRadius: '4px',
					border:
						'1.5px solid color-mix(in srgb, var(--krona-text) 40%, transparent)',
					background: checked ? 'var(--krona-accent-gradient)' : 'transparent',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					pointerEvents: 'none',
				}}
			>
				{checked ? <Check size={12} strokeWidth={3} color="#fff" /> : null}
			</Box>
			<Typography
				level="body-sm"
				sx={{
					color: 'var(--krona-text)',
					minWidth: 0,
					flex: 1,
					textAlign: 'left',
				}}
			>
				{taskOptionLabel(task)}
			</Typography>
		</>
	);

	const renderRewardPanel = () => (
		<Box
			sx={{
				p: 0,
				height: '100%',
				minHeight: 0,
				flex: 1,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				textAlign: 'center',
				width: '100%',
				minWidth: 0,
				overflow: 'hidden',
			}}
		>
			<Box sx={{ flexShrink: 0, width: '100%' }}>
				<Typography
					level="title-lg"
					sx={{
						...kronaTitleSx,
						color: 'var(--krona-text)',
						fontSize: { xs: 26, md: 30 },
						lineHeight: 1.2,
						mb: 0.5,
						textAlign: 'center',
					}}
				>
					{goalsWon
						? 'You earned your reward!'
						: hasRewardSelected
							? 'Your reward awaits!'
							: 'Choose your reward'}
				</Typography>
				{goalsWon ? (
					<Typography
						level="body-sm"
						sx={{
							color: '#fbbf24',
							mb: 4,
							fontWeight: 600,
							textAlign: 'center',
						}}
					>
						All goals completed — enjoy your treat!
					</Typography>
				) : hasRewardSelected ? (
					<Typography
						level="body-sm"
						sx={{
							color: 'var(--krona-text-muted)',
							mb: 4,
							textAlign: 'center',
						}}
					>
						Complete all of today&apos;s goals to unlock this reward.
					</Typography>
				) : (
					<Typography
						level="body-sm"
						sx={{
							color: 'var(--krona-text-muted)',
							mb: 4,
							textAlign: 'center',
						}}
					>
						Pick what you earn when you finish every goal today.
					</Typography>
				)}
			</Box>

			<Box
				sx={{
					flex: 1,
					minHeight: 0,
					width: '100%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					overflow: 'hidden',
				}}
			>
				<Box
					sx={{
						position: 'relative',
						height: { xs: 'auto', lg: '100%' },
						width: { xs: '100%', lg: 'auto' },
						maxHeight: '100%',
						maxWidth: '100%',
						aspectRatio: '1 / 1',
						borderRadius: '24px',
						overflow: 'hidden',
						transform: 'translateZ(0)',
						flexShrink: 1,
						lineHeight: 0,
						border: goalsWon ? '2px solid rgba(251, 191, 36, 0.5)' : 'none',
						boxShadow: goalsWon
							? '0 12px 60px rgba(0, 0, 0, 0.28), 0 0 60px rgba(251, 191, 36, 0.18)'
							: '0 12px 60px rgba(0, 0, 0, 0.22)',
					}}
				>
					<Box
						component="img"
						src={rewardDisplay?.imageSrc ?? TROPHY_REWARD_IMAGE}
						alt={rewardDisplay?.title ?? 'Reward'}
						sx={{
							position: 'absolute',
							inset: 0,
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							display: 'block',
							filter: goalsWon ? 'none' : 'blur(12px)',
							transform: goalsWon ? 'none' : 'scale(1.04)',
						}}
					/>
					{!goalsWon ? (
						<>
							<Box
								sx={{
									position: 'absolute',
									inset: 0,
									bgcolor: 'rgba(0, 0, 0, 0.16)',
									pointerEvents: 'none',
								}}
							/>
							<Box
								sx={{
									position: 'absolute',
									inset: 0,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									pointerEvents: 'none',
								}}
							>
								<Lock
									size={120}
									strokeWidth={1.75}
									color="rgba(255, 255, 255, 0.92)"
									aria-hidden
								/>
							</Box>
						</>
					) : null}
				</Box>
			</Box>

			<Box
				sx={{
					flexShrink: 0,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					gap: 2,
					width: '100%',
					mt: 4,
				}}
			>
				<Typography
					level="h3"
					sx={{
						color: 'var(--krona-text)',
						fontWeight: 600,
						textAlign: 'center',
					}}
				>
					{rewardDisplay?.title ?? 'No reward selected'}
				</Typography>
				<Button
					size="sm"
					onClick={openRewardModal}
					sx={{
						...kronaSecondaryButtonSx,
						width: 'auto',
						minWidth: 148,
					}}
				>
					{hasRewardSelected ? 'Change reward' : 'Choose reward'}
				</Button>
			</Box>
		</Box>
	);

	return (
		<Box
			sx={{
				flex: 1,
				display: 'flex',
				flexDirection: 'column',
				minHeight: 0,
				height: '100%',
				maxHeight: '100%',
				overflow: 'hidden',
				px: { xs: 0, md: 3 },
				pt: vacationActive ? { xs: 2, md: 3 } : 0,
				pb: 0,
				boxSizing: 'border-box',
			}}
		>
			<VacationModeBanner />
			{loading ? (
				<Box sx={{ pt: { xs: 2, md: 3 } }}>
					<ChallengesPageSkeleton />
				</Box>
			) : isEmptyToday ? (
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						flex: 1,
						px: 0,
					}}
				>
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							textAlign: 'center',
							maxWidth: 420,
						}}
					>
						<Box
							sx={{
								width: 72,
								height: 72,
								borderRadius: '20px',
								bgcolor: 'var(--krona-progress-track)',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								mb: 2.5,
							}}
						>
							<Trophy size={36} color="var(--krona-text)" aria-hidden />
						</Box>
						<Typography level="title-lg" sx={{ color: 'var(--krona-text)' }}>
							{DAILY_CHALLENGE_TITLE}
						</Typography>
						<Typography
							level="body-sm"
							sx={{
								color: 'var(--krona-text-muted)',
								mt: 1,
								mb: 3,
								lineHeight: 1.65,
							}}
						>
							{DAILY_CHALLENGE_DESCRIPTION}
						</Typography>
						<Button
							startDecorator={<Plus size={16} />}
							onClick={openCreate}
							sx={kronaPrimaryButtonSx}
						>
							Create goal
						</Button>
					</Box>
				</Box>
			) : (
				<Box
					className="krona-widget-scroll"
					sx={{
						flex: 1,
						minHeight: 0,
						overflowY: { xs: 'auto', lg: 'hidden' },
						overflowX: 'hidden',
						pt: vacationActive ? 0 : { xs: 2, md: 3, lg: 0 },
						pb: { ...CHALLENGES_SCROLL_END_SPACE, lg: 0 },
					}}
				>
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: {
								xs: '1fr',
								lg: 'minmax(0, 40%) minmax(0, 1fr)',
							},
							gap: { xs: 3, lg: 4 },
							alignItems: { xs: 'start', lg: 'stretch' },
							height: { xs: 'auto', lg: '100%' },
							minHeight: 0,
						}}
					>
						<Box
							className="krona-widget-scroll"
							sx={{
								minWidth: 0,
								alignSelf: 'start',
								height: { xs: 'auto', lg: '100%' },
								minHeight: 0,
								overflowY: { xs: 'visible', lg: 'auto' },
								overflowX: 'hidden',
								boxSizing: 'border-box',
								pt: { lg: vacationActive ? 0 : 3 },
								pb: { lg: CHALLENGES_SCROLL_END_SPACE.md },
							}}
						>
							<Box sx={{ mb: 2 }}>
								<Typography
									level="title-lg"
									sx={{ color: 'var(--krona-text)' }}
								>
									{DAILY_CHALLENGE_TITLE}
								</Typography>
								<Typography
									level="body-sm"
									sx={{
										color: 'var(--krona-text-muted)',
										mt: 1,
										lineHeight: 1.65,
										maxWidth: 480,
									}}
								>
									{DAILY_CHALLENGE_DESCRIPTION}
								</Typography>
							</Box>

							<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
								{todayChallenges.map(renderGoalCard)}
								{canAddGoal ? (
									<Box sx={{ mt: 1 }}>
										<Typography
											level="body-sm"
											sx={{
												color: 'var(--krona-text-muted)',
												mb: 1,
												lineHeight: 1.55,
											}}
										>
											Add another goal for today — pick a work-time target, a
											rest-time target, or tasks to finish.
											You can have up to {MAX_DAILY_CHALLENGES} goals per day,
											one of each type.
										</Typography>
										<Button
											size="sm"
											startDecorator={<Plus size={16} />}
											onClick={openCreate}
											sx={{
												...kronaSecondaryButtonSx,
												width: 'auto',
												alignSelf: 'flex-start',
											}}
										>
											Add goal ({todayChallenges.length}/{MAX_DAILY_CHALLENGES})
										</Button>
									</Box>
								) : null}
							</Box>
						</Box>

						<Box
							sx={{
								display: 'flex',
								flexDirection: 'column',
								minHeight: { lg: '100%' },
								height: { xs: 'auto', lg: '100%' },
								minWidth: 0,
								overflow: 'hidden',
								alignSelf: 'stretch',
								boxSizing: 'border-box',
								pt: { lg: vacationActive ? 0 : 3 },
								pb: { lg: CHALLENGES_SCROLL_END_SPACE.md },
							}}
						>
							{renderRewardPanel()}
						</Box>
					</Box>
				</Box>
			)}

			<Modal
				open={modalOpen}
				onClose={closeModal}
				sx={{ zIndex: CHALLENGE_MODAL_Z_INDEX }}
			>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						width: { xs: '94vw', sm: 440 },
						overflow: 'visible',
					}}
				>
					<IconButton
						onClick={closeModal}
						sx={{
							...kronaModalCloseButtonSx,
							position: 'absolute',
							top: 12,
							right: 12,
						}}
						aria-label="Close"
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ color: 'var(--krona-text)', mb: 0.5 }}>
						{isEditing ? 'Edit goal' : 'Add goal'}
					</Typography>
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', mb: 2.5 }}
					>
						{isEditing
							? 'Changing your goal may affect progress already tracked today.'
							: `Add up to ${MAX_DAILY_CHALLENGES} goals per day — one work, one rest, and one tasks goal.`}
					</Typography>

					{isEditing ? (
						<Sheet
							variant="soft"
							color="warning"
							sx={{
								mb: 2,
								p: 1.5,
								borderRadius: '12px',
								bgcolor: 'rgba(251, 191, 36, 0.12)',
								border: '1px solid rgba(251, 191, 36, 0.28)',
							}}
						>
							<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
								Editing a goal can change or reset today&apos;s progress.
							</Typography>
						</Sheet>
					) : null}

					<FormControl sx={{ mb: '12px', position: 'relative', zIndex: 3 }}>
						<FormLabel>Goal type</FormLabel>
						<Select
							value={form.challenge_type}
							onChange={(_, value) => {
								const nextType = (value ??
									availableGoalTypeOptions[0]?.value ??
									'focus_minutes') as ChallengeType;
								if (nextType === form.challenge_type) return;
								if (form.challenge_type === 'focus_minutes') {
									lastFocusMinutesRef.current = form.target_value;
								}
								if (form.challenge_type === 'rest_minutes') {
									lastRestMinutesRef.current = form.target_value;
								}
								setForm((prev) => ({
									...prev,
									challenge_type: nextType,
									target_value:
										nextType === 'focus_minutes'
											? lastFocusMinutesRef.current
											: nextType === 'rest_minutes'
												? lastRestMinutesRef.current
												: prev.task_ids.length || emptyTasksTarget,
									repeat_daily:
										nextType === 'focus_minutes' || nextType === 'rest_minutes'
											? prev.repeat_daily
											: false,
								}));
							}}
							sx={kronaDropdownControlSx}
							renderValue={() => (
								<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
									{goalTypeLabel}
								</Typography>
							)}
							slotProps={challengeSelectSlotProps}
						>
							{availableGoalTypeOptions.map((option) => (
								<Option
									key={option.value}
									value={option.value}
									label={option.label}
									sx={{ ...kronaMenuItemSx, py: 1 }}
								>
									{option.label}
								</Option>
							))}
						</Select>
						{focusGoalBlocked ? (
							<FormHelperText sx={{ color: 'var(--krona-text-muted)' }}>
								Only one work time goal is allowed per day.
							</FormHelperText>
						) : null}
						{restGoalBlocked ? (
							<FormHelperText sx={{ color: 'var(--krona-text-muted)' }}>
								Only one rest time goal is allowed per day.
							</FormHelperText>
						) : null}
						{tasksGoalBlocked ? (
							<FormHelperText sx={{ color: 'var(--krona-text-muted)' }}>
								Only one tasks goal is allowed per day — and only daily
								(repeatable) tasks can be added.
							</FormHelperText>
						) : null}
					</FormControl>

					{form.challenge_type === 'focus_minutes' ? (
						<FormControl sx={{ mb: '12px' }}>
							<FormLabel>Hours to work</FormLabel>
							<Input
								type="number"
								placeholder={kronaPlaceholders.challenges.focusHours}
								value={String(
									Math.max(0.5, Math.round((form.target_value / 60) * 10) / 10),
								)}
								slotProps={{ input: { min: 0.5, step: 0.5 } }}
								onChange={(e) => {
									const hours = Math.max(0.5, Number(e.target.value) || 0.5);
									setForm((prev) => ({
										...prev,
										target_value: Math.round(hours * 60),
									}));
								}}
								sx={kronaInputSx}
							/>
						</FormControl>
					) : null}

					{form.challenge_type === 'rest_minutes' ? (
						<FormControl sx={{ mb: '12px' }}>
							<FormLabel>Hours to rest</FormLabel>
							<Input
								type="number"
								placeholder={kronaPlaceholders.challenges.restHours}
								value={String(
									Math.max(0.5, Math.round((form.target_value / 60) * 10) / 10),
								)}
								slotProps={{ input: { min: 0.5, step: 0.5 } }}
								onChange={(e) => {
									const hours = Math.max(0.5, Number(e.target.value) || 0.5);
									setForm((prev) => ({
										...prev,
										target_value: Math.round(hours * 60),
									}));
								}}
								sx={kronaInputSx}
							/>
						</FormControl>
					) : null}

					{form.challenge_type === 'tasks' ? (
						<Box sx={{ mb: 2, position: 'relative', zIndex: 2 }}>
							<FormControl
								sx={{ mb: '12px', position: 'relative' }}
								ref={taskSearchRef}
							>
								<FormLabel>Search daily tasks</FormLabel>
								<Input
									placeholder="Search for a daily task"
									value={taskPickerSearch}
									onChange={(e) => {
										setTaskPickerSearch(e.target.value);
										setTaskSearchOpen(true);
									}}
									onFocus={() => {
										if (taskPickerSearch.trim()) setTaskSearchOpen(true);
									}}
									onMouseDown={(e) => e.stopPropagation()}
									onClick={(e) => e.stopPropagation()}
									onKeyDown={(e) => e.stopPropagation()}
									sx={kronaInputSx}
								/>
								{taskSearchOpen && taskPickerSearch.trim() ? (
									<Box
										sx={{
											...challengeTaskListboxSx,
											position: 'absolute',
											top: '100%',
											left: 0,
											right: 0,
											mt: 0.5,
											zIndex: CHALLENGE_SELECT_LISTBOX_Z_INDEX + 1,
										}}
									>
										{searchTaskMatches.length === 0 ? (
											<Typography
												level="body-sm"
												sx={{
													color: 'var(--krona-text-muted)',
													px: 1.5,
													py: 1.25,
												}}
											>
												{hasDailyTasksForPicker
													? 'No daily tasks match your search.'
													: 'No daily tasks yet. Mark a task as repeatable daily first.'}
											</Typography>
										) : (
											<List>
												{searchTaskMatches.map((task) => {
													const checked = form.task_ids.includes(task.id);
													return (
														<ListItemButton
															key={task.id}
															onMouseDown={(e) => e.preventDefault()}
															onClick={() => toggleTaskInForm(task.id)}
															sx={{
																...kronaMenuItemSx,
																display: 'flex',
																alignItems: 'center',
																gap: 1.25,
																py: 1,
															}}
														>
															{renderTaskPickerRow(task, checked)}
														</ListItemButton>
													);
												})}
											</List>
										)}
									</Box>
								) : null}
							</FormControl>
							<FormControl sx={{ mb: '12px' }}>
								<FormLabel>Daily tasks to complete</FormLabel>
								<Select
									multiple
									value={form.task_ids}
									disabled={tasksLoading}
									onChange={(_, value) =>
										setForm((prev) => {
											const task_ids = (value ?? []) as string[];
											return {
												...prev,
												task_ids,
												target_value:
													prev.challenge_type === 'tasks' && task_ids.length > 0
														? task_ids.length
														: prev.target_value,
											};
										})
									}
									sx={kronaDropdownControlSx}
									placeholder="Select daily tasks"
									renderValue={() => {
										if (form.task_ids.length === 0) {
											return (
												<Typography
													level="body-sm"
													sx={{ color: 'var(--krona-text-muted)' }}
												>
													Select daily tasks
												</Typography>
											);
										}
										return `${form.task_ids.length} task${form.task_ids.length === 1 ? '' : 's'} selected`;
									}}
									slotProps={challengeSelectSlotProps}
								>
									{filteredTasksForPicker.map((task) => {
										const checked = form.task_ids.includes(task.id);
										return (
											<Option
												key={task.id}
												value={task.id}
												label={taskOptionLabel(task)}
												sx={{
													...kronaMenuItemSx,
													display: 'flex',
													alignItems: 'center',
													gap: 1.25,
													py: 1,
													backgroundColor: 'transparent',
													'&.Mui-selected, &[aria-selected="true"]': {
														backgroundColor: 'transparent',
														color: 'var(--krona-text)',
													},
													'&.Mui-selected:hover, &[aria-selected="true"]:hover':
														{
															backgroundColor: 'var(--krona-secondary-bg)',
														},
												}}
											>
												{renderTaskPickerRow(task, checked)}
											</Option>
										);
									})}
								</Select>
								<FormHelperText sx={{ color: 'var(--krona-text-muted)' }}>
									Only tasks marked repeatable daily appear here.
								</FormHelperText>
							</FormControl>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									gap: 2,
									px: 0.25,
									py: 0.5,
								}}
							>
								<Typography
									level="body-sm"
									sx={{ color: 'var(--krona-text)', fontWeight: 500 }}
								>
									Prioritize selected tasks
								</Typography>
								<KronaSwitch
									checked={prioritizeSelectedTasks}
									onChange={setPrioritizeSelectedTasks}
									aria-label="Prioritize selected tasks"
								/>
							</Box>
						</Box>
					) : form.challenge_type === 'focus_minutes' ||
					  form.challenge_type === 'rest_minutes' ? (
						<FormControl sx={{ mb: 2 }}>
							<Box
								sx={{
									p: 1.5,
									borderRadius: '12px',
									border: '1px solid var(--krona-surface-border)',
									bgcolor: 'var(--krona-widget-bg)',
								}}
							>
								<Checkbox
									size="sm"
									label={
										form.challenge_type === 'rest_minutes'
											? 'Repeat this rest goal daily'
											: 'Repeat this focus goal daily'
									}
									checked={form.repeat_daily}
									onChange={(e) =>
										setForm((prev) => ({
											...prev,
											repeat_daily: e.target.checked,
										}))
									}
									sx={{ color: 'var(--krona-text)', alignItems: 'flex-start' }}
								/>
								<Typography
									level="body-xs"
									sx={{
										color: 'var(--krona-text-muted)',
										mt: 1,
										pl: 3.5,
										lineHeight: 1.5,
									}}
								>
									{form.challenge_type === 'rest_minutes'
										? "We'll set up the same rest goal for you each day so you can protect recovery time."
										: "We'll set up the same focus goal for you each day so you can build a streak."}
								</Typography>
							</Box>
						</FormControl>
					) : null}

					{formError ? (
						<Typography level="body-sm" sx={{ color: '#f87171', mb: 1.5 }}>
							{formError}
						</Typography>
					) : null}

					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
						<Button
							variant="plain"
							onClick={closeModal}
							sx={kronaSecondaryButtonSx}
						>
							Cancel
						</Button>
						<Button
							loading={saving}
							onClick={() => void handleSave()}
							sx={kronaPrimaryButtonSx}
						>
							{isEditing ? 'Save goal' : 'Add goal'}
						</Button>
					</Box>
				</ModalDialog>
			</Modal>

			<Modal
				open={rewardModalOpen}
				onClose={() => {
					if (!hasRewardSelected) return;
					setRewardModalOpen(false);
					setRewardFormError(null);
				}}
				sx={{ zIndex: CHALLENGE_MODAL_Z_INDEX }}
			>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						width: { xs: '94vw', sm: 480 },
						maxHeight: '90vh',
						overflow: 'auto',
					}}
				>
					<IconButton
						onClick={() => {
							if (!hasRewardSelected) return;
							setRewardModalOpen(false);
							setRewardFormError(null);
						}}
						sx={{
							...kronaModalCloseButtonSx,
							position: 'absolute',
							top: 12,
							right: 12,
						}}
						aria-label="Close"
						disabled={!hasRewardSelected}
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ color: 'var(--krona-text)', mb: 0.5 }}>
						{hasRewardSelected ? 'Change your reward' : 'Choose your reward'}
					</Typography>
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', mb: 2 }}
					>
						Pick a preset reward or name your own — your reward card shows the
						full image.
					</Typography>

					<Box sx={{ ...kronaTabBarSx, mb: 2 }}>
						<Box
							component="button"
							type="button"
							onClick={() => setRewardPickerTab('preset')}
							sx={{
								...kronaTabButtonSx(rewardPickerTab === 'preset'),
								flex: 1,
							}}
						>
							Preset rewards
						</Box>
						<Box
							component="button"
							type="button"
							onClick={() => setRewardPickerTab('custom')}
							sx={{
								...kronaTabButtonSx(rewardPickerTab === 'custom'),
								flex: 1,
							}}
						>
							Custom name
						</Box>
					</Box>

					{rewardPickerTab === 'preset' ? (
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
								gap: 1,
								mb: 2,
								maxHeight: 360,
								overflowY: 'auto',
								pr: 0.5,
							}}
						>
							{CHALLENGE_GIFTS.map((gift) => (
								<Button
									key={gift.key}
									disabled={savingReward}
									onClick={() => void handleSelectPresetReward(gift.key)}
									sx={{
										...kronaSecondaryButtonSx,
										display: 'flex',
										width: '100%',
										height: 'auto',
										minHeight: 56,
										px: 1.25,
										py: 1.25,
										flexDirection: 'row',
										alignItems: 'center',
										justifyContent: 'flex-start',
										gap: 1,
										borderColor:
											rewardGiftKey === gift.key
												? 'rgba(73, 93, 253, 0.6)'
												: 'var(--krona-surface-border)',
										bgcolor:
											rewardGiftKey === gift.key
												? 'rgba(73, 93, 253, 0.12)'
												: 'var(--krona-widget-bg)',
									}}
								>
									<Box
										aria-hidden
										sx={{
											fontSize: 28,
											lineHeight: 1,
											flexShrink: 0,
											width: 36,
											textAlign: 'center',
										}}
									>
										{gift.emoji}
									</Box>
									<Typography
										level="body-sm"
										sx={{
											color: 'var(--krona-text)',
											fontWeight: 600,
											lineHeight: 1.25,
											textAlign: 'left',
										}}
									>
										{challengeGiftRewardTitle(gift)}
									</Typography>
								</Button>
							))}
						</Box>
					) : (
						<FormControl sx={{ mb: 2 }}>
							<FormLabel>Reward name</FormLabel>
							<Input
								placeholder="e.g. Ice cream sundae"
								value={customRewardName}
								onChange={(e) => setCustomRewardName(e.target.value)}
								sx={kronaInputSx}
							/>
							<FormHelperText>
								Your reward card will show this name with the trophy image.
							</FormHelperText>
							<Box
								sx={{
									mt: 2,
									display: 'flex',
									justifyContent: 'center',
								}}
							>
								<Box
									component="img"
									src={TROPHY_REWARD_IMAGE}
									alt="Trophy reward preview"
									sx={{
										width: 120,
										height: 120,
										borderRadius: '16px',
										objectFit: 'cover',
										border: '1px solid var(--krona-surface-border)',
									}}
								/>
							</Box>
						</FormControl>
					)}

					{rewardFormError ? (
						<Typography level="body-sm" sx={{ color: '#f87171', mb: 1.5 }}>
							{rewardFormError}
						</Typography>
					) : null}

					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
						{hasRewardSelected ? (
							<Button
								variant="plain"
								onClick={() => {
									setRewardModalOpen(false);
									setRewardFormError(null);
								}}
								sx={kronaSecondaryButtonSx}
							>
								Cancel
							</Button>
						) : null}
						{rewardPickerTab === 'custom' ? (
							<Button
								loading={savingReward}
								onClick={() => void handleSaveCustomReward()}
								sx={kronaPrimaryButtonSx}
							>
								Save reward
							</Button>
						) : null}
					</Box>
				</ModalDialog>
			</Modal>

			<Modal
				open={Boolean(deleteGoalPending)}
				onClose={closeDeleteGoalModal}
				sx={{ zIndex: CHALLENGE_MODAL_Z_INDEX + 20 }}
			>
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
						onClick={closeDeleteGoalModal}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography
						level="h4"
						sx={{ mb: 1, pr: 4, color: 'var(--krona-text)' }}
					>
						Delete daily challenge?
					</Typography>
					<Typography
						level="body-md"
						sx={{
							mb: 2,
							color: 'var(--krona-text-muted)',
							lineHeight: 1.5,
						}}
					>
						{deleteGoalPending ? (
							<>
								<strong style={{ color: 'var(--krona-text)' }}>
									{challengeGoalTitle(deleteGoalPending)}
								</strong>{' '}
								will be permanently deleted. Today&apos;s progress for this goal
								will be cancelled
								{deleteGoalPending.repeat_daily
									? ', and it will no longer repeat automatically each day'
									: ''}
								. This cannot be undone.
							</>
						) : (
							'This daily challenge will be permanently deleted. This cannot be undone.'
						)}
					</Typography>
					<Box sx={{ display: 'flex', gap: 1 }}>
						<Button
							fullWidth
							disabled={saving}
							onClick={closeDeleteGoalModal}
							sx={kronaSecondaryButtonSx}
						>
							Cancel
						</Button>
						<Button
							fullWidth
							loading={saving}
							onClick={() => {
								if (!deleteGoalPending) return;
								void handleDeleteGoal(deleteGoalPending);
							}}
							sx={kronaDeleteButtonSx}
						>
							Delete
						</Button>
					</Box>
				</ModalDialog>
			</Modal>
		</Box>
	);
}
