'use client';

import * as React from 'react';
import {
	Box,
	Button,
	Checkbox,
	Chip,
	FormControl,
	FormHelperText,
	FormLabel,
	IconButton,
	Input,
	LinearProgress,
	Modal,
	ModalDialog,
	Option,
	Select,
	Sheet,
	Typography,
} from '@mui/joy';
import { Check, Edit, Plus, Trophy, X } from 'lucide-react';
import dayjs from 'dayjs';
import { CHALLENGE_GIFTS } from '@/lib/challengeGifts';
import {
	canCreateChallengeToday,
	challengeGift,
	challengeProgressLabel,
	challengeProgressPercent,
	challengeTypeLabel,
	createDailyChallenge,
	DAILY_CHALLENGE_DESCRIPTION,
	DAILY_CHALLENGE_TITLE,
	ensureRepeatDailyFocusChallenge,
	fetchAllChallenges,
	getTodayChallenge,
	syncDailyChallengeProgress,
	updateDailyChallenge,
	type ChallengeType,
	type DailyChallenge,
} from '@/lib/challenges';
import { notifyChallengesUpdated } from '@/lib/kronaDataEvents';
import { supabase } from '@/lib/supabaseClient';
import {
	kronaDropdownControlSx,
	kronaDropdownSurfaceSx,
	kronaInputSx,
	kronaMenuItemSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	kronaWidgetCardSx,
} from '@/lib/kronaStyles';

const CHALLENGE_MODAL_Z_INDEX = 1400;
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
	{ value: 'focus_minutes', label: 'Focus time (minutes)' },
];

function taskOptionLabel(task: TaskOption): string {
	return task.projectName ? `${task.projectName} · ${task.name}` : task.name;
}

type TaskOption = { id: string; name: string; projectName: string | null };

const emptyForm = {
	challenge_type: 'tasks' as ChallengeType,
	target_value: 3,
	gift_key: CHALLENGE_GIFTS[0]?.key ?? 'coffee',
	task_ids: [] as string[],
	repeat_daily: false,
};

type ChallengeForm = typeof emptyForm;

function challengeToForm(challenge: DailyChallenge): ChallengeForm {
	return {
		challenge_type: challenge.challenge_type,
		target_value: challenge.target_value,
		gift_key: challenge.gift_key,
		task_ids: challenge.task_ids,
		repeat_daily: challenge.repeat_daily,
	};
}

function formChangedFrom(a: ChallengeForm, b: ChallengeForm): boolean {
	return (
		a.challenge_type !== b.challenge_type ||
		a.target_value !== b.target_value ||
		a.gift_key !== b.gift_key ||
		a.repeat_daily !== b.repeat_daily ||
		a.task_ids.length !== b.task_ids.length ||
		a.task_ids.some((id, i) => id !== b.task_ids[i])
	);
}

export default function ChallengesApp() {
	const [challenges, setChallenges] = React.useState<DailyChallenge[]>([]);
	const [tasks, setTasks] = React.useState<TaskOption[]>([]);
	const [loading, setLoading] = React.useState(true);
	const [modalOpen, setModalOpen] = React.useState(false);
	const [editingChallenge, setEditingChallenge] = React.useState<DailyChallenge | null>(null);
	const [editBaseline, setEditBaseline] = React.useState<ChallengeForm | null>(null);
	const [editAcknowledged, setEditAcknowledged] = React.useState(false);
	const [form, setForm] = React.useState(emptyForm);
	const [formError, setFormError] = React.useState<string | null>(null);
	const [saving, setSaving] = React.useState(false);

	const reload = React.useCallback(async () => {
		setLoading(true);
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		await syncDailyChallengeProgress();
		await ensureRepeatDailyFocusChallenge();
		const [rows, taskRes] = await Promise.all([
			fetchAllChallenges(),
			user
				? supabase
						.from('tasks')
						.select('id, name, project_id, projects(name)')
						.eq('user_id', user.id)
						.neq('status', 'done')
						.order('name')
				: Promise.resolve({ data: [] }),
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
		setLoading(false);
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
		return () => {
			window.removeEventListener('krona:tasks-updated', onRefresh);
			window.removeEventListener('krona:sessions-updated', onRefresh);
		};
	}, [reload]);

	const todayKey = dayjs().format('YYYY-MM-DD');
	const todayChallenge = getTodayChallenge(challenges, todayKey);
	const todayChallenges = todayChallenge ? [todayChallenge] : [];
	const pastChallenges = challenges.filter((c) => c.challenge_date !== todayKey);
	const canCreateToday = canCreateChallengeToday(challenges, todayKey);
	const isEmptyToday = !loading && !todayChallenge;
	const isEditing = editingChallenge !== null;
	const formHasMaterialChanges =
		isEditing && editBaseline != null && formChangedFrom(form, editBaseline);
	const goalTypeLabel =
		goalTypeOptions.find((o) => o.value === form.challenge_type)?.label ?? 'Select goal type';

	const resetForm = () => {
		setForm(emptyForm);
		setFormError(null);
		setEditingChallenge(null);
		setEditBaseline(null);
		setEditAcknowledged(false);
	};

	const handleSave = async () => {
		if (form.challenge_type === 'tasks' && form.task_ids.length === 0) {
			setFormError('Pick at least one task, or switch to focus time.');
			return;
		}
		if (isEditing && formHasMaterialChanges && !editAcknowledged) {
			setFormError('Confirm that you understand editing may affect today\'s progress.');
			return;
		}

		setSaving(true);
		const payload = {
			challenge_type: form.challenge_type,
			target_value: form.target_value,
			task_ids: form.challenge_type === 'tasks' ? form.task_ids : [],
			gift_key: form.gift_key,
			repeat_daily: form.challenge_type === 'focus_minutes' ? form.repeat_daily : false,
		};

		const saved = isEditing
			? await updateDailyChallenge(editingChallenge!.id, payload)
			: await createDailyChallenge(payload);

		setSaving(false);
		if (!saved) {
			setFormError(
				isEditing
					? 'Could not update your daily challenge.'
					: canCreateToday
						? 'Could not create challenge. Run the latest database migration.'
						: 'You already have a daily challenge for today.',
			);
			return;
		}

		if (isEditing) {
			await syncDailyChallengeProgress();
		}

		notifyChallengesUpdated();
		setModalOpen(false);
		resetForm();
		void reload();
	};

	const selectedGift = CHALLENGE_GIFTS.find((g) => g.key === form.gift_key);
	const todayCompleted = todayChallenge?.status === 'completed';

	const renderChallengeCard = (challenge: DailyChallenge) => {
		const pct = challengeProgressPercent(challenge);
		const gift = challengeGift(challenge);
		const completed = challenge.status === 'completed';

		return (
			<Sheet
				key={challenge.id}
				sx={{
					...kronaWidgetCardSx,
					p: 2,
					height: 'auto',
					display: 'flex',
					flexDirection: 'column',
					gap: 1.25,
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
					<Trophy size={22} color="var(--krona-text)" style={{ flexShrink: 0, marginTop: 2 }} />
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography level="title-sm" sx={{ color: 'var(--krona-text)', fontWeight: 700 }}>
							{DAILY_CHALLENGE_TITLE}
						</Typography>
						<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mt: 0.25 }}>
							{challengeTypeLabel(challenge.challenge_type, challenge.repeat_daily)} ·{' '}
							{challengeProgressLabel(challenge)}
						</Typography>
						{challenge.repeat_daily && challenge.challenge_type === 'focus_minutes' ? (
							<Chip size="sm" variant="soft" sx={{ mt: 0.75, alignSelf: 'flex-start' }}>
								Repeats daily
							</Chip>
						) : null}
						{gift ? (
							<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}>
								{gift.label} — {gift.description}
							</Typography>
						) : null}
					</Box>
					<Chip
						size="sm"
						variant="soft"
						color={completed ? 'success' : 'neutral'}
						sx={{ flexShrink: 0 }}
					>
						{completed ? 'Won!' : `${pct}%`}
					</Chip>
					<IconButton
						size="sm"
						aria-label={completed ? 'Daily challenge completed' : 'Edit daily challenge'}
						onClick={() => {
							if (!completed) openEdit(challenge);
						}}
						disabled={completed}
						sx={{ flexShrink: 0 }}
					>
						{completed ? (
							<Trophy size={16} />
						) : (
							<Edit size={16} />
						)}
					</IconButton>
				</Box>
				<LinearProgress
					determinate
					value={pct}
					sx={{
						'--LinearProgress-radius': '999px',
						'--LinearProgress-thickness': '8px',
						bgcolor: 'rgba(255,255,255,0.08)',
						'& .MuiLinearProgress-bar': {
							background: completed
								? 'linear-gradient(45deg, #4ade80, #22c55e)'
								: 'var(--krona-accent-gradient)',
						},
					}}
				/>
				{completed ? (
					<Typography level="body-sm" sx={{ color: '#4ade80', fontWeight: 600 }}>
						Complete — enjoy your {gift?.label.toLowerCase() ?? 'reward'}! Come back tomorrow for a
						new daily challenge.
					</Typography>
				) : null}
				{completed && challenge.repeat_daily && challenge.challenge_type === 'focus_minutes' ? (
					<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
						This focus goal repeats daily — tomorrow&apos;s challenge will be ready for you
						automatically.
					</Typography>
				) : null}
			</Sheet>
		);
	};

	const openCreate = () => {
		if (!canCreateToday) return;
		resetForm();
		setModalOpen(true);
	};

	const openEdit = (challenge: DailyChallenge) => {
		const nextForm = challengeToForm(challenge);
		setEditingChallenge(challenge);
		setEditBaseline(nextForm);
		setEditAcknowledged(false);
		setForm(nextForm);
		setFormError(null);
		setModalOpen(true);
	};

	const closeModal = () => {
		setModalOpen(false);
		resetForm();
	};

	return (
		<Box
			sx={{
				flex: 1,
				display: 'flex',
				flexDirection: 'column',
				minHeight: 0,
				px: { xs: 2, md: 0 },
				pb: 4,
			}}
		>
			{isEmptyToday ? (
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						minHeight: pastChallenges.length > 0 ? 'auto' : 0,
						py: pastChallenges.length > 0 ? { xs: 4, md: 6 } : 0,
					}}
				>
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							textAlign: 'center',
							maxWidth: 420,
							width: '100%',
							color: 'var(--krona-text)',
						}}
					>
					<Trophy
						size={56}
						strokeWidth={1.25}
						color="var(--krona-text)"
						style={{ opacity: 0.48, marginBottom: 24 }}
						aria-hidden
					/>
					<Typography
						level="title-lg"
						sx={{ color: 'var(--krona-text)', fontWeight: 700, mb: 1.5 }}
					>
						{DAILY_CHALLENGE_TITLE}
					</Typography>
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', mb: 3, lineHeight: 1.6, maxWidth: 360 }}
					>
						{DAILY_CHALLENGE_DESCRIPTION}
					</Typography>
					<Button startDecorator={<Plus size={16} />} onClick={openCreate} sx={kronaPrimaryButtonSx}>
						Create daily challenge
					</Button>
					</Box>
				</Box>
			) : (
				<>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'space-between',
							gap: 2,
							mb: 3,
							flexWrap: 'wrap',
						}}
					>
						<Box sx={{ maxWidth: 520 }}>
							<Typography
								level="title-lg"
								sx={{ color: 'var(--krona-text)', fontWeight: 700 }}
							>
								{DAILY_CHALLENGE_TITLE}
							</Typography>
							<Typography
								level="body-sm"
								sx={{ color: 'var(--krona-text-muted)', mt: 0.5, lineHeight: 1.6 }}
							>
								{DAILY_CHALLENGE_DESCRIPTION}
							</Typography>
						</Box>
						{todayCompleted ? (
							<Typography
								level="body-sm"
								sx={{
									color: 'var(--krona-text-muted)',
									alignSelf: 'center',
									maxWidth: 220,
									textAlign: { xs: 'left', sm: 'right' },
								}}
							>
								Completed for today — you can start a new daily challenge tomorrow.
							</Typography>
						) : (
							<Button
								startDecorator={<Edit size={16} />}
								onClick={() => todayChallenge && openEdit(todayChallenge)}
								sx={kronaPrimaryButtonSx}
							>
								Edit daily challenge
							</Button>
						)}
					</Box>

					{loading ? (
						<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
							Loading…
						</Typography>
					) : (
						<Box
							sx={{
								display: 'grid',
								gap: 2,
								gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
							}}
						>
							{todayChallenges.map(renderChallengeCard)}
						</Box>
					)}
				</>
			)}

			{pastChallenges.length > 0 ? (
				<Box sx={{ mt: isEmptyToday ? 6 : 4 }}>
					<Typography level="title-md" sx={{ color: 'var(--krona-text)', mb: 2, fontWeight: 700 }}>
						Recent history
					</Typography>
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
						{pastChallenges.slice(0, 8).map(renderChallengeCard)}
					</Box>
				</Box>
			) : null}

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
					<Typography level="h4" sx={{ color: 'var(--krona-text)', fontWeight: 700, mb: 0.5 }}>
						{isEditing ? 'Edit daily challenge' : DAILY_CHALLENGE_TITLE}
					</Typography>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mb: 2.5 }}>
						{isEditing
							? 'One daily challenge per day. Changing your goal may affect progress already tracked today.'
							: DAILY_CHALLENGE_DESCRIPTION}
					</Typography>

					{isEditing && formHasMaterialChanges ? (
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
								Editing your daily challenge can change or reset today&apos;s progress.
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
							onChange={(_, value) =>
								setForm((prev) => ({
									...prev,
									challenge_type: (value ?? 'tasks') as ChallengeType,
									repeat_daily:
										(value ?? 'tasks') === 'focus_minutes' ? prev.repeat_daily : false,
								}))
							}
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
							{form.challenge_type === 'tasks' ? 'Number of tasks' : 'Minutes to focus'}
						</FormLabel>
						<Input
							type="number"
							value={String(form.target_value)}
							slotProps={{ input: { min: 1 } }}
							onChange={(e) =>
								setForm((prev) => ({
									...prev,
									target_value: Math.max(1, Number(e.target.value) || 1),
								}))
							}
							sx={kronaInputSx}
						/>
					</FormControl>

					{form.challenge_type === 'tasks' ? (
						<FormControl sx={{ mb: 2, position: 'relative', zIndex: 2 }}>
							<FormLabel>Tasks to complete</FormLabel>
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
								{tasks.map((task) => {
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
							<FormHelperText>Pick the tasks that count toward this challenge.</FormHelperText>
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
									We&apos;ll set up the same focus challenge for you each day so you can build
									a streak.
								</Typography>
							</Box>
						</FormControl>
					)}

					<FormControl sx={{ mb: 2, position: 'relative', zIndex: 1 }}>
						<FormLabel>Gift yourself when you win</FormLabel>
						<Select
							value={form.gift_key}
							onChange={(_, value) =>
								setForm((prev) => ({ ...prev, gift_key: String(value ?? '') }))
							}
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
									{gift.label}
								</Option>
							))}
						</Select>
						{selectedGift ? (
							<FormHelperText>{selectedGift.description}</FormHelperText>
						) : null}
					</FormControl>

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
							onClick={() => void handleSave()}
							disabled={isEditing && formHasMaterialChanges && !editAcknowledged}
							sx={kronaPrimaryButtonSx}
						>
							{isEditing ? 'Save changes' : 'Create daily challenge'}
						</Button>
					</Box>
				</ModalDialog>
			</Modal>
		</Box>
	);
}
