'use client';

import * as React from 'react';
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
import { Check, Clock, Edit, ListChecks, Plus, Trash2, Trophy, X } from 'lucide-react';
import dayjs from 'dayjs';
import KronaMoreMenuButton from '@/components/krona/KronaMoreMenuButton';
import VacationModeBanner from '@/components/VacationModeBanner';
import ChallengesPageSkeleton from '@/components/challenges/ChallengesPageSkeleton';
import { CHALLENGE_GIFTS, challengeGiftRewardTitle } from '@/lib/challengeGifts';
import {
	allTodayGoalsCompleted,
	canAddChallengeToday,
	challengeGoalStatusLabel,
	challengeGoalTitle,
	createDailyChallenge,
	DAILY_CHALLENGE_DESCRIPTION,
	DAILY_CHALLENGE_TITLE,
	deleteDailyChallenge,
	ensureRepeatDailyFocusChallenge,
	fetchDailyChallenges,
	getTodayChallenges,
	MAX_DAILY_CHALLENGES,
	syncDailyChallengeProgress,
	todayRewardGiftKey,
	updateDailyChallenge,
	updateTodayRewardGift,
	type ChallengeType,
	type DailyChallenge,
} from '@/lib/challenges';
import { notifyChallengesUpdated } from '@/lib/kronaDataEvents';
import { showKronaSuccess } from '@/lib/kronaToast';
import { supabase } from '@/lib/supabaseClient';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	kronaDropdownControlSx,
	kronaDropdownSurfaceSx,
	kronaInputSx,
	kronaMenuItemDeleteSx,
	kronaMenuItemSx,
	kronaMenuSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	kronaWidgetCardSx,
} from '@/lib/kronaStyles';

const CHALLENGE_MODAL_Z_INDEX = 1400;
const CHALLENGE_SAVE_TIMEOUT_MS = 15_000;

async function withChallengeSaveTimeout<T>(
	promise: Promise<T>,
	actionLabel: string,
): Promise<T> {
	return Promise.race([
		promise,
		new Promise<T>((_, reject) => {
			setTimeout(() => {
				reject(new Error(`${actionLabel} timed out. Check your connection and try again.`));
			}, CHALLENGE_SAVE_TIMEOUT_MS);
		}),
	]);
}
const CHALLENGE_SELECT_LISTBOX_Z_INDEX = 1600;

const challengeTaskListboxSx = {
	...kronaDropdownSurfaceSx,
	zIndex: CHALLENGE_SELECT_LISTBOX_Z_INDEX,
	maxHeight: 240,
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
	{ value: 'tasks', label: 'Complete tasks' },
	{ value: 'focus_minutes', label: 'Focus time (hours)' },
];

function taskOptionLabel(task: TaskOption): string {
	return task.projectName ? `${task.projectName} · ${task.name}` : task.name;
}

type TaskOption = { id: string; name: string; projectName: string | null };

const emptyForm = {
	challenge_type: 'tasks' as ChallengeType,
	target_value: 3,
	task_ids: [] as string[],
	repeat_daily: false,
};

const emptyFocusHours = 4;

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
	const [challenges, setChallenges] = React.useState<DailyChallenge[]>([]);
	const [tasks, setTasks] = React.useState<TaskOption[]>([]);
	const [loading, setLoading] = React.useState(true);
	const [modalOpen, setModalOpen] = React.useState(false);
	const [rewardModalOpen, setRewardModalOpen] = React.useState(false);
	const [rewardModalMode, setRewardModalMode] = React.useState<'create' | 'edit'>('create');
	const [rewardGiftKey, setRewardGiftKey] = React.useState(CHALLENGE_GIFTS[0]?.key ?? 'coffee');
	const [rewardFormError, setRewardFormError] = React.useState<string | null>(null);
	const [editingChallenge, setEditingChallenge] = React.useState<DailyChallenge | null>(null);
	const [editAcknowledged, setEditAcknowledged] = React.useState(false);
	const [form, setForm] = React.useState(emptyForm);
	const [formError, setFormError] = React.useState<string | null>(null);
	const [saving, setSaving] = React.useState(false);
	const [taskPickerSearch, setTaskPickerSearch] = React.useState('');
	const hasLoadedOnceRef = React.useRef(false);

	const reload = React.useCallback(async (options?: { silent?: boolean }) => {
		if (!hasLoadedOnceRef.current && !options?.silent) {
			setLoading(true);
		}

		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			setLoading(false);
			return;
		}

		const todayKey = dayjs().format('YYYY-MM-DD');
		const [rows, taskRes] = await Promise.all([
			fetchDailyChallenges({ userId: user.id, dateKey: todayKey }),
			supabase
				.from('tasks')
				.select('id, name, project_id, projects(name)')
				.eq('user_id', user.id)
				.neq('status', 'done')
				.order('name'),
		]);

		setChallenges(rows);
		setTasks(
			(taskRes.data ?? []).map((row) => ({
				id: row.id,
				name: row.name,
				projectName:
					row.projects && typeof row.projects === 'object' && 'name' in row.projects
						? String((row.projects as { name: string }).name)
						: null,
			})),
		);
		hasLoadedOnceRef.current = true;
		setLoading(false);

		void (async () => {
			await Promise.all([
				syncDailyChallengeProgress(todayKey, { userId: user.id }),
				ensureRepeatDailyFocusChallenge({ userId: user.id }),
			]);
			const fresh = await fetchDailyChallenges({ userId: user.id, dateKey: todayKey });
			setChallenges(fresh);
		})();
	}, []);

	React.useEffect(() => {
		void reload();
	}, [reload]);

	React.useEffect(() => {
		const onRefresh = () => {
			void reload();
		};
		window.addEventListener('krona:tasks-updated', onRefresh);
		window.addEventListener('krona:sessions-updated', onRefresh);
		window.addEventListener('krona:challenges-updated', onRefresh);
		return () => {
			window.removeEventListener('krona:tasks-updated', onRefresh);
			window.removeEventListener('krona:sessions-updated', onRefresh);
			window.removeEventListener('krona:challenges-updated', onRefresh);
		};
	}, [reload]);

	const todayKey = dayjs().format('YYYY-MM-DD');
	const todayChallenges = getTodayChallenges(challenges, todayKey);
	const canAddGoal = canAddChallengeToday(challenges, todayKey);
	const hasTodayGoals = todayChallenges.length > 0;
	const isEmptyToday = !loading && !hasTodayGoals;
	const isEditing = editingChallenge !== null;
	const persistedRewardKey = todayRewardGiftKey(challenges, todayKey);
	const rewardKey = persistedRewardKey ?? rewardGiftKey;
	const rewardGift = CHALLENGE_GIFTS.find((g) => g.key === rewardKey) ?? CHALLENGE_GIFTS[0];
	const goalsWon = allTodayGoalsCompleted(challenges, todayKey);
	const goalTypeLabel =
		goalTypeOptions.find((o) => o.value === form.challenge_type)?.label ?? 'Select goal type';

	const resetForm = () => {
		setForm(emptyForm);
		setFormError(null);
		setTaskPickerSearch('');
		setEditingChallenge(null);
		setEditAcknowledged(false);
	};

	const handleSave = async () => {
		if (saving) return;
		if (form.challenge_type === 'tasks' && form.task_ids.length === 0) {
			setFormError('Pick at least one task, or switch to focus time.');
			return;
		}
		if (isEditing && !editAcknowledged) {
			setFormError('Confirm that you understand editing may affect today\'s progress.');
			return;
		}

		setSaving(true);
		setFormError(null);
		try {
			const basePayload = {
				challenge_type: form.challenge_type,
				target_value: form.target_value,
				task_ids: form.challenge_type === 'tasks' ? form.task_ids : [],
				repeat_daily: form.challenge_type === 'focus_minutes' ? form.repeat_daily : false,
			};

			const result = isEditing
				? await withChallengeSaveTimeout(
						updateDailyChallenge(editingChallenge!.id, basePayload),
						'Saving your goal',
					)
				: await withChallengeSaveTimeout(
						createDailyChallenge({ ...basePayload, gift_key: rewardKey }),
						'Adding your goal',
					);

			if (!result.ok) {
				setFormError(result.error);
				return;
			}

			if (isEditing) {
				await syncDailyChallengeProgress(todayKey);
			}

			notifyChallengesUpdated();
			setModalOpen(false);
			resetForm();
			showKronaSuccess(isEditing ? 'Goal updated.' : 'Goal added.');
			void reload();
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

	const handleSaveReward = async () => {
		setSaving(true);
		setRewardFormError(null);
		try {
			if (hasTodayGoals) {
				const ok = await updateTodayRewardGift(rewardGiftKey, todayKey);
				if (!ok) {
					setRewardFormError('Could not update your reward.');
					return;
				}
				notifyChallengesUpdated();
				void reload();
			}
			setRewardModalOpen(false);
		} catch (error) {
			console.warn('[challenges] reward save failed', error);
			setRewardFormError('Could not update your reward.');
		} finally {
			setSaving(false);
		}
	};

	const handleDeleteGoal = async (challenge: DailyChallenge) => {
		setSaving(true);
		setFormError(null);
		try {
			const ok = await deleteDailyChallenge(challenge.id);
			if (!ok) {
				setFormError('Could not delete this goal.');
				return;
			}
			notifyChallengesUpdated();
			setModalOpen(false);
			resetForm();
			showKronaSuccess('Goal deleted.');
			void reload();
		} catch (error) {
			console.warn('[challenges] delete failed', error);
			setFormError('Could not delete this goal.');
		} finally {
			setSaving(false);
		}
	};

	const renderGoalCard = (challenge: DailyChallenge) => {
		const completed = challenge.status === 'completed';
		const GoalIcon = challenge.challenge_type === 'tasks' ? ListChecks : Clock;

		return (
			<Sheet
				key={challenge.id}
				sx={{
					...kronaWidgetCardSx,
					position: 'relative',
					p: 2,
					pt: completed ? 2 : 1.5,
					height: 'auto',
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
							<Menu placement="bottom-end" sx={{ ...kronaMenuSx, zIndex: 1500 }}>
								<MenuItem onClick={() => openEdit(challenge)}>
									<Edit size={16} style={{ marginRight: 8 }} />
									Edit
								</MenuItem>
								<MenuItem
									onClick={() => void handleDeleteGoal(challenge)}
									sx={kronaMenuItemDeleteSx}
								>
									<Trash2 size={16} style={{ marginRight: 8 }} />
									Delete
								</MenuItem>
							</Menu>
						</Dropdown>
					)}
				</Box>

				<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, pr: 4 }}>
					<Box
						sx={{
							width: 40,
							height: 40,
							borderRadius: '12px',
							bgcolor: 'rgba(255,255,255,0.08)',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
						}}
					>
						<GoalIcon size={20} color="var(--krona-text)" aria-hidden />
					</Box>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography level="title-sm" sx={{ color: 'var(--krona-text)', fontWeight: 600 }}>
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
			</Sheet>
		);
	};

	const openCreate = () => {
		if (!canAddGoal) return;
		resetForm();
		setTaskPickerSearch('');
		setModalOpen(true);
	};

	const openRewardModal = (mode: 'create' | 'edit') => {
		setRewardModalMode(mode);
		setRewardGiftKey(rewardKey ?? CHALLENGE_GIFTS[0]?.key ?? 'coffee');
		setRewardFormError(null);
		setRewardModalOpen(true);
	};

	const openEdit = (challenge: DailyChallenge) => {
		const nextForm = challengeToForm(challenge);
		setEditingChallenge(challenge);
		setEditAcknowledged(false);
		setForm(nextForm);
		setFormError(null);
		setTaskPickerSearch('');
		setModalOpen(true);
	};

	const closeModal = () => {
		setModalOpen(false);
		resetForm();
	};

	const filteredTasksForPicker = React.useMemo(() => {
		const query = taskPickerSearch.trim().toLowerCase();
		const selectedIds = new Set(form.task_ids);
		const matchesSearch = (task: (typeof tasks)[number]) => {
			if (!query) return true;
			const label = taskOptionLabel(task).toLowerCase();
			return label.includes(query) || task.name.toLowerCase().includes(query);
		};
		const filtered = query ? tasks.filter(matchesSearch) : tasks;
		const selectedMissing = tasks.filter(
			(task) => selectedIds.has(task.id) && !filtered.some((t) => t.id === task.id),
		);
		return [...selectedMissing, ...filtered];
	}, [tasks, taskPickerSearch, form.task_ids]);

	const renderRewardPanel = (mode: 'create' | 'edit') => (
		<Sheet
			sx={{
				...kronaWidgetCardSx,
				p: { xs: 2, md: 2.5 },
				minHeight: { lg: 420 },
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Typography level="title-sm" sx={{ color: 'var(--krona-text)', mb: 2 }}>
				{goalsWon ? 'You earned your reward!' : 'Your reward awaits!'}
			</Typography>
			<Box
				sx={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 2,
				}}
			>
				<Box
					sx={{
						width: '100%',
						maxWidth: 360,
						aspectRatio: '4 / 3',
						borderRadius: '20px',
						overflow: 'hidden',
						border: '1px solid rgba(255,255,255,0.12)',
						bgcolor: 'rgba(255,255,255,0.04)',
						backgroundImage: rewardGift?.imageSrc
							? `url(${rewardGift.imageSrc})`
							: undefined,
						backgroundSize: 'cover',
						backgroundPosition: 'center',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					{!rewardGift?.imageSrc ? (
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', px: 2, textAlign: 'center' }}
						>
							{rewardGift?.emoji ?? '🎁'} Reward image coming soon
						</Typography>
					) : null}
				</Box>
				<Typography
					level="h3"
					sx={{
						color: 'var(--krona-text)',
						fontWeight: 600,
						textAlign: 'center',
					}}
				>
					{rewardGift ? challengeGiftRewardTitle(rewardGift) : 'Pick a reward'}
				</Typography>
				<Button
					size="sm"
					variant="plain"
					onClick={() => openRewardModal(mode)}
					sx={{ color: 'var(--krona-text-muted)' }}
				>
					{mode === 'create' ? 'Choose reward' : 'Change reward'}
				</Button>
			</Box>
		</Sheet>
	);

	return (
		<Box
			sx={{
				flex: 1,
				display: 'flex',
				flexDirection: 'column',
				minHeight: 0,
				px: { xs: 2, md: 3 },
				py: { xs: 2, md: 3 },
				pb: 4,
			}}
		>
			<VacationModeBanner />
			{loading ? (
				<ChallengesPageSkeleton />
			) : isEmptyToday ? (
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', lg: '1.05fr 0.95fr' },
						gap: { xs: 3, lg: 4 },
						alignItems: 'start',
						flex: 1,
					}}
				>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							minHeight: { xs: 'auto', lg: 420 },
							px: 2,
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
									bgcolor: 'rgba(255,255,255,0.08)',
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
					{renderRewardPanel('create')}
				</Box>
			) : (
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', lg: '1.05fr 0.95fr' },
					gap: { xs: 3, lg: 4 },
					alignItems: 'start',
					flex: 1,
				}}
			>
				<Box sx={{ minWidth: 0 }}>
					<Box sx={{ mb: 2 }}>
						<Typography level="title-lg" sx={{ color: 'var(--krona-text)' }}>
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
									sx={{ color: 'var(--krona-text-muted)', mb: 1, lineHeight: 1.55 }}
								>
									Add another goal for today — pick tasks to finish or a focus-time target.
									You can have up to {MAX_DAILY_CHALLENGES} goals per day.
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

				{renderRewardPanel('edit')}
			</Box>
			)}

			<Modal open={modalOpen} onClose={closeModal} sx={{ zIndex: CHALLENGE_MODAL_Z_INDEX }}>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						width: { xs: '94vw', sm: 440 },
						overflow: 'visible',
					}}
				>
					<IconButton
						onClick={closeModal}
						sx={{ ...kronaModalCloseButtonSx, position: 'absolute', top: 12, right: 12 }}
						aria-label="Close"
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ color: 'var(--krona-text)', mb: 0.5 }}>
						{isEditing ? 'Edit goal' : 'Add goal'}
					</Typography>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mb: 2.5 }}>
						{isEditing
							? 'Changing your goal may affect progress already tracked today.'
							: `Add up to ${MAX_DAILY_CHALLENGES} goals per day — task goals or focus time.`}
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
							<Typography level="body-sm" sx={{ color: 'var(--krona-text)', mb: 1 }}>
								Editing a goal can change or reset today&apos;s progress.
							</Typography>
							<Checkbox
								size="sm"
								label="I understand this may affect my progress today"
								checked={editAcknowledged}
								onChange={(e) => setEditAcknowledged(e.target.checked)}
								sx={{ color: 'var(--krona-text)' }}
							/>
						</Sheet>
					) : null}

					<FormControl sx={{ mb: 2, position: 'relative', zIndex: 3 }}>
						<FormLabel>Goal type</FormLabel>
						<Select
							value={form.challenge_type}
							onChange={(_, value) => {
								const nextType = (value ?? 'tasks') as ChallengeType;
								setForm((prev) => ({
									...prev,
									challenge_type: nextType,
									target_value:
										nextType === 'focus_minutes'
											? emptyFocusHours * 60
											: prev.challenge_type === 'focus_minutes'
												? 3
												: prev.target_value,
									repeat_daily:
										nextType === 'focus_minutes' ? prev.repeat_daily : false,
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
							{goalTypeOptions.map((option) => (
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
					</FormControl>

					<FormControl sx={{ mb: 2 }}>
						<FormLabel>
							{form.challenge_type === 'tasks' ? 'Number of tasks' : 'Hours to work'}
						</FormLabel>
						<Input
							type="number"
							placeholder={
								form.challenge_type === 'tasks'
									? kronaPlaceholders.challenges.taskCount
									: kronaPlaceholders.challenges.focusHours
							}
							value={
								form.challenge_type === 'tasks'
									? String(form.target_value)
									: String(
											Math.max(
												0.5,
												Math.round((form.target_value / 60) * 10) / 10,
											),
										)
							}
							slotProps={{
								input: {
									min: 1,
									step: form.challenge_type === 'tasks' ? 1 : 0.5,
								},
							}}
							onChange={(e) => {
								const raw = Number(e.target.value);
								const safe =
									form.challenge_type === 'tasks'
										? Math.max(1, Math.round(raw) || 1)
										: Math.max(0.5, raw || 0.5);
								setForm((prev) => ({
									...prev,
									target_value:
										prev.challenge_type === 'tasks'
											? safe
											: Math.round(safe * 60),
								}));
							}}
							sx={kronaInputSx}
						/>
					</FormControl>

					{form.challenge_type === 'tasks' ? (
						<FormControl sx={{ mb: 2, position: 'relative', zIndex: 2 }}>
							<FormLabel>Tasks to complete</FormLabel>
							<Input
								placeholder={kronaPlaceholders.search.tasks}
								value={taskPickerSearch}
								onChange={(e) => setTaskPickerSearch(e.target.value)}
								onMouseDown={(e) => e.stopPropagation()}
								onClick={(e) => e.stopPropagation()}
								onKeyDown={(e) => e.stopPropagation()}
								sx={{ ...kronaInputSx, mb: 1 }}
							/>
							<Select
								multiple
								value={form.task_ids}
								onChange={(_, value) =>
									setForm((prev) => ({
										...prev,
										task_ids: (value ?? []) as string[],
									}))
								}
								sx={kronaDropdownControlSx}
								placeholder="Select tasks"
								renderValue={() => {
									if (form.task_ids.length === 0) {
										return (
											<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
												Select tasks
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
											}}
										>
											<Box
												aria-hidden
												sx={{
													width: 18,
													height: 18,
													flexShrink: 0,
													borderRadius: '4px',
													border:
														'1.5px solid color-mix(in srgb, var(--krona-text) 40%, transparent)',
													background: checked
														? 'var(--krona-accent-gradient)'
														: 'transparent',
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
													pointerEvents: 'none',
												}}
											>
												{checked ? (
													<Check size={12} strokeWidth={3} color="#fff" />
												) : null}
											</Box>
											<Typography
												level="body-sm"
												sx={{
													color: 'var(--krona-text)',
													minWidth: 0,
													flex: 1,
												}}
											>
												{taskOptionLabel(task)}
											</Typography>
										</Option>
									);
								})}
							</Select>
							{taskPickerSearch.trim() && filteredTasksForPicker.length === 0 ? (
								<FormHelperText>No tasks match your search.</FormHelperText>
							) : (
								<FormHelperText>Pick the tasks that count toward this challenge.</FormHelperText>
							)}
						</FormControl>
					) : (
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
									label="Repeat this focus goal daily"
									checked={form.repeat_daily}
									onChange={(e) =>
										setForm((prev) => ({ ...prev, repeat_daily: e.target.checked }))
									}
									sx={{ color: 'var(--krona-text)', alignItems: 'flex-start' }}
								/>
								<Typography
									level="body-xs"
									sx={{ color: 'var(--krona-text-muted)', mt: 1, pl: 3.5, lineHeight: 1.5 }}
								>
									We&apos;ll set up the same focus goal for you each day so you can build
									a streak.
								</Typography>
							</Box>
						</FormControl>
					)}

					{formError ? (
						<Typography level="body-sm" sx={{ color: '#f87171', mb: 1.5 }}>
							{formError}
						</Typography>
					) : null}

					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
						<Button variant="plain" onClick={closeModal} sx={kronaSecondaryButtonSx}>
							Cancel
						</Button>
						<Button
							loading={saving}
							disabled={isEditing && !editAcknowledged}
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
					setRewardModalOpen(false);
					setRewardFormError(null);
				}}
				sx={{ zIndex: CHALLENGE_MODAL_Z_INDEX }}
			>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						width: { xs: '94vw', sm: 400 },
					}}
				>
					<IconButton
						onClick={() => {
							setRewardModalOpen(false);
							setRewardFormError(null);
						}}
						sx={{ ...kronaModalCloseButtonSx, position: 'absolute', top: 12, right: 12 }}
						aria-label="Close"
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ color: 'var(--krona-text)', mb: 0.5 }}>
						{rewardModalMode === 'create' ? 'Choose your reward' : 'Change your reward'}
					</Typography>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mb: 2 }}>
						{rewardModalMode === 'create'
							? 'Pick what you earn when you complete all of today\'s goals. You can change it later.'
							: 'Complete all of today\'s goals to unlock this reward.'}
					</Typography>
					<FormControl sx={{ mb: 2 }}>
						<FormLabel>Reward</FormLabel>
						<Select
							value={rewardGiftKey}
							onChange={(_, value) => setRewardGiftKey(String(value ?? ''))}
							sx={kronaDropdownControlSx}
							slotProps={challengeSelectSlotProps}
						>
							{CHALLENGE_GIFTS.map((gift) => (
								<Option
									key={gift.key}
									value={gift.key}
									label={gift.label}
									sx={{ ...kronaMenuItemSx, py: 1 }}
								>
									{gift.emoji} {challengeGiftRewardTitle(gift)}
								</Option>
							))}
						</Select>
					</FormControl>
					{rewardFormError ? (
						<Typography level="body-sm" sx={{ color: '#f87171', mb: 1.5 }}>
							{rewardFormError}
						</Typography>
					) : null}
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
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
						<Button
							loading={saving}
							onClick={() => void handleSaveReward()}
							sx={kronaPrimaryButtonSx}
						>
							{rewardModalMode === 'create' ? 'Save reward' : 'Update reward'}
						</Button>
					</Box>
				</ModalDialog>
			</Modal>
		</Box>
	);
}
