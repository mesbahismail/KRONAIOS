import dayjs from 'dayjs';
import { notifyChallengesUpdated } from '@/lib/kronaDataEvents';
import type { ChallengeGift } from '@/lib/challengeGifts';
import { getChallengeGift } from '@/lib/challengeGifts';
import { supabase } from '@/lib/supabaseClient';

export const DAILY_CHALLENGE_TITLE = 'My daily challenge';

export const DAILY_CHALLENGE_DESCRIPTION =
	'Complete your daily quests and earn the rewards you\u2019ve worked for. Small wins today create bigger achievements tomorrow.';

export const MAX_DAILY_CHALLENGES = 3;

export type ChallengeType = 'tasks' | 'focus_minutes';
export type ChallengeStatus = 'active' | 'completed' | 'archived';

export type DailyChallenge = {
	id: string;
	user_id: string;
	title: string;
	challenge_type: ChallengeType;
	target_value: number;
	progress_value: number;
	task_ids: string[];
	gift_key: string;
	challenge_date: string;
	status: ChallengeStatus;
	completed_at: string | null;
	repeat_daily: boolean;
	created_at: string;
	updated_at: string;
};

export type ChallengeInput = {
	challenge_type: ChallengeType;
	target_value: number;
	task_ids?: string[];
	gift_key: string;
	challenge_date?: string;
	repeat_daily?: boolean;
};

function mapRow(row: Record<string, unknown>): DailyChallenge {
	return {
		id: String(row.id),
		user_id: String(row.user_id),
		title: String(row.title ?? ''),
		challenge_type: row.challenge_type as ChallengeType,
		target_value: Number(row.target_value ?? 0),
		progress_value: Number(row.progress_value ?? 0),
		task_ids: Array.isArray(row.task_ids) ? (row.task_ids as string[]) : [],
		gift_key: String(row.gift_key ?? ''),
		challenge_date: String(row.challenge_date ?? dayjs().format('YYYY-MM-DD')),
		status: (row.status as ChallengeStatus) ?? 'active',
		completed_at: row.completed_at ? String(row.completed_at) : null,
		repeat_daily: Boolean(row.repeat_daily),
		created_at: String(row.created_at ?? ''),
		updated_at: String(row.updated_at ?? ''),
	};
}

export function challengeProgressPercent(challenge: DailyChallenge): number {
	if (challenge.target_value <= 0) return 0;
	return Math.min(
		100,
		Math.round((challenge.progress_value / challenge.target_value) * 100),
	);
}

export function challengeProgressLabel(challenge: DailyChallenge): string {
	if (challenge.challenge_type === 'tasks') {
		return `${Math.min(challenge.progress_value, challenge.target_value)}/${challenge.target_value} tasks`;
	}
	return `${Math.min(challenge.progress_value, challenge.target_value)}/${challenge.target_value} min`;
}

export function challengeGoalTitle(challenge: DailyChallenge): string {
	if (challenge.challenge_type === 'tasks') {
		return `Finish ${challenge.target_value} task${challenge.target_value === 1 ? '' : 's'}`;
	}
	if (challenge.target_value % 60 === 0 && challenge.target_value >= 60) {
		const hours = challenge.target_value / 60;
		return `Work ${hours} hour${hours === 1 ? '' : 's'}`;
	}
	return `Focus ${challenge.target_value} minutes`;
}

export function challengeGoalStatusLabel(challenge: DailyChallenge): string {
	if (challenge.status === 'completed') return 'Finished!';
	if (challenge.challenge_type === 'tasks') {
		const done = Math.min(challenge.progress_value, challenge.target_value);
		return `${done}/${challenge.target_value} Finished`;
	}
	const remaining = Math.max(0, challenge.target_value - challenge.progress_value);
	if (remaining >= 60) {
		const hours = Math.ceil(remaining / 60);
		return `${hours} Hour${hours === 1 ? '' : 's'} left`;
	}
	return `${remaining} min left`;
}

export function getTodayChallenges(
	challenges: DailyChallenge[],
	dateKey: string = todayDateKey(),
): DailyChallenge[] {
	return challenges
		.filter((c) => c.challenge_date === dateKey)
		.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function challengeTypeLabel(type: ChallengeType, repeatDaily = false): string {
	if (type === 'tasks') return 'Complete tasks';
	return repeatDaily ? 'Daily focus time' : 'Focus time';
}

export function getTodayChallenge(
	challenges: DailyChallenge[],
	dateKey: string = todayDateKey(),
): DailyChallenge | null {
	return getTodayChallenges(challenges, dateKey)[0] ?? null;
}

export function canAddChallengeToday(
	challenges: DailyChallenge[],
	dateKey: string = todayDateKey(),
): boolean {
	return getTodayChallenges(challenges, dateKey).length < MAX_DAILY_CHALLENGES;
}

/** @deprecated Use canAddChallengeToday */
export function canCreateChallengeToday(
	challenges: DailyChallenge[],
	dateKey: string = todayDateKey(),
): boolean {
	return canAddChallengeToday(challenges, dateKey);
}

export function todayRewardGiftKey(
	challenges: DailyChallenge[],
	dateKey: string = todayDateKey(),
): string | null {
	return getTodayChallenges(challenges, dateKey)[0]?.gift_key ?? null;
}

export function allTodayGoalsCompleted(
	challenges: DailyChallenge[],
	dateKey: string = todayDateKey(),
): boolean {
	const today = getTodayChallenges(challenges, dateKey);
	return today.length > 0 && today.every((c) => c.status === 'completed');
}

export function challengeGift(challenge: DailyChallenge): ChallengeGift | undefined {
	return getChallengeGift(challenge.gift_key);
}

function todayDateKey(): string {
	return dayjs().format('YYYY-MM-DD');
}

function isSameLocalDay(iso: string, dateKey: string): boolean {
	return dayjs(iso).format('YYYY-MM-DD') === dateKey;
}

async function computeTaskProgress(
	userId: string,
	taskIds: string[],
	dateKey: string,
): Promise<number> {
	const { data: tasks } = await supabase
		.from('tasks')
		.select('id, status, updated_at')
		.eq('user_id', userId);

	return computeTaskProgressFromTasks(tasks ?? [], taskIds, dateKey);
}

function computeTaskProgressFromTasks(
	tasks: Array<{ id: string; status: string | null; updated_at: string | null }>,
	taskIds: string[],
	dateKey: string,
): number {
	const doneToday = tasks.filter((task) => {
		if (task.status !== 'done') return false;
		if (!task.updated_at || !isSameLocalDay(task.updated_at, dateKey)) return false;
		if (taskIds.length === 0) return true;
		return taskIds.includes(task.id);
	});

	return doneToday.length;
}

async function computeFocusProgress(userId: string, dateKey: string): Promise<number> {
	const start = dayjs(dateKey).startOf('day').toISOString();
	const end = dayjs(dateKey).endOf('day').toISOString();

	const { data: sessions } = await supabase
		.from('sessions')
		.select('duration_seconds, session_kind, started_at')
		.eq('user_id', userId)
		.eq('session_kind', 'work')
		.gte('started_at', start)
		.lte('started_at', end);

	const totalSeconds = (sessions ?? []).reduce(
		(sum, row) => sum + Number(row.duration_seconds ?? 0),
		0,
	);
	return Math.floor(totalSeconds / 60);
}

export async function fetchDailyChallenges(options?: {
	dateKey?: string;
	includeArchived?: boolean;
	userId?: string;
}): Promise<DailyChallenge[]> {
	const dateKey = options?.dateKey ?? todayDateKey();
	let userId = options?.userId;
	if (!userId) {
		const { data: userRes } = await supabase.auth.getUser();
		if (!userRes.user) return [];
		userId = userRes.user.id;
	}

	let query = supabase
		.from('daily_challenges')
		.select('*')
		.eq('user_id', userId)
		.eq('challenge_date', dateKey)
		.order('created_at', { ascending: true });

	if (!options?.includeArchived) {
		query = query.neq('status', 'archived');
	}

	const { data, error } = await query;
	if (error) {
		console.warn('[challenges] fetch failed', error.message);
		return [];
	}
	return (data ?? []).map((row) => mapRow(row as Record<string, unknown>));
}

export async function fetchAllChallenges(): Promise<DailyChallenge[]> {
	const { data: userRes } = await supabase.auth.getUser();
	const user = userRes.user;
	if (!user) return [];

	const { data, error } = await supabase
		.from('daily_challenges')
		.select('*')
		.eq('user_id', user.id)
		.order('challenge_date', { ascending: false })
		.order('created_at', { ascending: false })
		.limit(60);

	if (error) {
		console.warn('[challenges] fetch all failed', error.message);
		return [];
	}
	return (data ?? []).map((row) => mapRow(row as Record<string, unknown>));
}

export async function ensureRepeatDailyFocusChallenge(options?: {
	userId?: string;
}): Promise<void> {
	let userId = options?.userId;
	if (!userId) {
		const { data: userRes } = await supabase.auth.getUser();
		if (!userRes.user) return;
		userId = userRes.user.id;
	}

	const dateKey = todayDateKey();
	const { data: existingToday } = await supabase
		.from('daily_challenges')
		.select('id')
		.eq('user_id', userId)
		.eq('challenge_date', dateKey)
		.limit(1);

	if ((existingToday?.length ?? 0) >= MAX_DAILY_CHALLENGES) return;

	const { data: template } = await supabase
		.from('daily_challenges')
		.select('*')
		.eq('user_id', userId)
		.eq('repeat_daily', true)
		.eq('challenge_type', 'focus_minutes')
		.order('challenge_date', { ascending: false })
		.limit(1)
		.maybeSingle();

	if (!template || template.challenge_date === dateKey) return;

	await createDailyChallenge({
		challenge_type: 'focus_minutes',
		target_value: Number(template.target_value),
		gift_key: String(template.gift_key),
		task_ids: [],
		challenge_date: dateKey,
		repeat_daily: true,
	});
}

export async function createDailyChallenge(input: ChallengeInput): Promise<DailyChallenge | null> {
	const { data: userRes } = await supabase.auth.getUser();
	const user = userRes.user;
	if (!user) return null;

	const challengeDate = input.challenge_date ?? todayDateKey();
	const { data: existing } = await supabase
		.from('daily_challenges')
		.select('id, gift_key')
		.eq('user_id', user.id)
		.eq('challenge_date', challengeDate)
		.order('created_at', { ascending: true });

	if ((existing?.length ?? 0) >= MAX_DAILY_CHALLENGES) {
		console.warn('[challenges] max daily goals reached');
		return null;
	}

	const inheritedGift = existing?.[0]?.gift_key;
	const giftKey = input.gift_key || inheritedGift || 'coffee';

	const payload = {
		user_id: user.id,
		title: DAILY_CHALLENGE_TITLE,
		challenge_type: input.challenge_type,
		target_value: Math.max(1, Math.round(input.target_value)),
		task_ids: input.task_ids ?? [],
		gift_key: giftKey,
		challenge_date: challengeDate,
		status: 'active' as const,
		progress_value: 0,
		repeat_daily:
			input.challenge_type === 'focus_minutes' ? Boolean(input.repeat_daily) : false,
	};

	const { data, error } = await supabase
		.from('daily_challenges')
		.insert(payload)
		.select('*')
		.single();

	if (error) {
		console.warn('[challenges] create failed', error.message);
		return null;
	}
	return mapRow(data as Record<string, unknown>);
}

export async function updateDailyChallenge(
	id: string,
	patch: Partial<ChallengeInput> & { status?: ChallengeStatus },
): Promise<DailyChallenge | null> {
	const updates: Record<string, unknown> = {};
	if (patch.challenge_type !== undefined) updates.challenge_type = patch.challenge_type;
	if (patch.target_value !== undefined) {
		updates.target_value = Math.max(1, Math.round(patch.target_value));
	}
	if (patch.task_ids !== undefined) updates.task_ids = patch.task_ids;
	if (patch.gift_key !== undefined) updates.gift_key = patch.gift_key;
	if (patch.challenge_date !== undefined) updates.challenge_date = patch.challenge_date;
	if (patch.status !== undefined) updates.status = patch.status;
	if (patch.repeat_daily !== undefined) updates.repeat_daily = patch.repeat_daily;
	if (patch.challenge_type !== undefined && patch.challenge_type !== 'focus_minutes') {
		updates.repeat_daily = false;
	}

	const { data, error } = await supabase
		.from('daily_challenges')
		.update(updates)
		.eq('id', id)
		.select('*')
		.single();

	if (error) {
		console.warn('[challenges] update failed', error.message);
		return null;
	}
	return mapRow(data as Record<string, unknown>);
}

export async function updateTodayRewardGift(
	giftKey: string,
	dateKey: string = todayDateKey(),
): Promise<boolean> {
	const { data: userRes } = await supabase.auth.getUser();
	const user = userRes.user;
	if (!user) return false;

	const { error } = await supabase
		.from('daily_challenges')
		.update({ gift_key: giftKey })
		.eq('user_id', user.id)
		.eq('challenge_date', dateKey);

	if (error) {
		console.warn('[challenges] update reward failed', error.message);
		return false;
	}
	return true;
}

export async function deleteDailyChallenge(id: string): Promise<boolean> {
	const { error } = await supabase.from('daily_challenges').delete().eq('id', id);
	if (error) {
		console.warn('[challenges] delete failed', error.message);
		return false;
	}
	return true;
}

/** Recompute progress from tasks/sessions and mark completed when target is met. */
export async function syncDailyChallengeProgress(
	dateKey: string = todayDateKey(),
	options?: { userId?: string },
): Promise<DailyChallenge[]> {
	let userId = options?.userId;
	if (!userId) {
		const { data: userRes } = await supabase.auth.getUser();
		if (!userRes.user) return [];
		userId = userRes.user.id;
	}

	const { data: rows, error } = await supabase
		.from('daily_challenges')
		.select('*')
		.eq('user_id', userId)
		.eq('challenge_date', dateKey)
		.eq('status', 'active');

	if (error || !rows?.length) return [];

	const challenges = rows.map((row) => mapRow(row as Record<string, unknown>));
	const needsTasks = challenges.some((c) => c.challenge_type === 'tasks');
	const needsFocus = challenges.some((c) => c.challenge_type === 'focus_minutes');

	const [tasksResult, focusMinutes] = await Promise.all([
		needsTasks
			? supabase
					.from('tasks')
					.select('id, status, updated_at')
					.eq('user_id', userId)
			: Promise.resolve({ data: [] as Array<{ id: string; status: string | null; updated_at: string | null }> }),
		needsFocus ? computeFocusProgress(userId, dateKey) : Promise.resolve(0),
	]);

	const allTasks = tasksResult.data ?? [];

	const updated = (
		await Promise.all(
			challenges.map(async (challenge) => {
				const progress =
					challenge.challenge_type === 'tasks'
						? computeTaskProgressFromTasks(allTasks, challenge.task_ids, dateKey)
						: focusMinutes;

				const completed = progress >= challenge.target_value;
				if (progress === challenge.progress_value && !completed) {
					return challenge;
				}

				const patch: Record<string, unknown> = { progress_value: progress };
				if (completed) {
					patch.status = 'completed';
					patch.completed_at = new Date().toISOString();
				}

				const { data: saved, error: saveError } = await supabase
					.from('daily_challenges')
					.update(patch)
					.eq('id', challenge.id)
					.select('*')
					.single();

				if (saveError || !saved) return challenge;
				return mapRow(saved as Record<string, unknown>);
			}),
		)
	).filter((challenge) => challenge.progress_value !== rows.find((r) => r.id === challenge.id)?.progress_value ||
		challenge.status !== rows.find((r) => r.id === challenge.id)?.status);

	if (updated.length > 0 && typeof window !== 'undefined') {
		notifyChallengesUpdated();
	}

	return updated;
}

export function pickPrimaryChallenge(challenges: DailyChallenge[]): DailyChallenge | null {
	const active = challenges.filter((c) => c.status === 'active');
	if (active.length === 0) {
		return challenges.find((c) => c.status === 'completed') ?? null;
	}
	return active[0];
}

export function aggregateProgressPercent(challenges: DailyChallenge[]): number {
	const active = challenges.filter((c) => c.status === 'active');
	if (active.length === 0) {
		const completed = challenges.filter((c) => c.status === 'completed');
		return completed.length > 0 ? 100 : 0;
	}
	const sum = active.reduce((acc, c) => acc + challengeProgressPercent(c), 0);
	return Math.round(sum / active.length);
}
