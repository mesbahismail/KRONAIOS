import { notifySessionsUpdated } from '@/lib/kronaDataEvents';
import { SELECTED_TASK_ID_KEY } from '@/lib/selectedTimerTask';
import { recordDailyWorkRest } from '@/lib/taskTimeSync';
import { supabase } from '@/lib/supabaseClient';

export type LocalSessionEntry = { timestamp: number; duration: number };

export const POMODORO_SESSIONS_KEY = 'pomodoro_sessions';
export const POMODORO_REST_SESSIONS_KEY = 'pomodoro_rest_sessions';

export type SessionRow = {
	duration_seconds: number;
	session_kind: 'work' | 'rest';
	started_at: string;
	task_id?: string | null;
};

export function readLocalSessions(key: string): LocalSessionEntry[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = window.localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as LocalSessionEntry[]) : [];
	} catch {
		return [];
	}
}

function sessionStartedAt(entry: LocalSessionEntry): string {
	return new Date(entry.timestamp - entry.duration * 1000).toISOString();
}

function sessionDedupeKey(
	kind: 'work' | 'rest',
	startedAt: string,
	durationSeconds: number,
): string {
	return `${kind}:${startedAt}:${durationSeconds}`;
}

export async function resolveValidTaskId(
	userId: string,
	taskId: string | null | undefined,
): Promise<string | null> {
	if (!taskId) return null;
	const { data } = await supabase
		.from('tasks')
		.select('id')
		.eq('id', taskId)
		.eq('user_id', userId)
		.maybeSingle();
	return data?.id ?? null;
}

/** Persist one completed work/rest session to Supabase. */
export async function persistSessionToDb(
	userId: string,
	input: {
		timestamp: number;
		duration: number;
		sessionKind: 'work' | 'rest';
		taskId?: string | null;
	},
): Promise<boolean> {
	if (input.duration <= 0) return false;

	let taskId: string | null = null;
	if (input.sessionKind === 'work') {
		const rawTaskId = input.taskId ?? readSelectedTaskId();
		taskId = await resolveValidTaskId(userId, rawTaskId);
	}

	const startedAt = sessionStartedAt({
		timestamp: input.timestamp,
		duration: input.duration,
	});

	const { error } = await supabase.from('sessions').insert({
		user_id: userId,
		started_at: startedAt,
		duration_seconds: input.duration,
		session_kind: input.sessionKind,
		task_id: taskId,
	});
	if (error) {
		console.warn('[sessionSync] session insert failed:', error.message);
		return false;
	}

	await recordDailyWorkRest(
		userId,
		input.sessionKind,
		input.duration,
		input.timestamp,
	);
	return true;
}

function readSelectedTaskId(): string | null {
	try {
		return window.localStorage.getItem(SELECTED_TASK_ID_KEY);
	} catch {
		return null;
	}
}

/** Push local timer sessions into Supabase when DB writes previously failed. */
export async function backfillLocalSessionsToDb(userId: string): Promise<void> {
	const workLocal = readLocalSessions(POMODORO_SESSIONS_KEY);
	const restLocal = readLocalSessions(POMODORO_REST_SESSIONS_KEY);
	if (workLocal.length === 0 && restLocal.length === 0) return;

	const since = new Date();
	since.setDate(since.getDate() - 365);
	const { data: existing } = await supabase
		.from('sessions')
		.select('started_at,duration_seconds,session_kind')
		.eq('user_id', userId)
		.gte('started_at', since.toISOString());

	const existingKeys = new Set(
		(existing || []).map((row) =>
			sessionDedupeKey(
				row.session_kind as 'work' | 'rest',
				row.started_at,
				Number(row.duration_seconds || 0),
			),
		),
	);

	let inserted = false;
	for (const entry of workLocal) {
		if (entry.duration <= 0) continue;
		const startedAt = sessionStartedAt(entry);
		const key = sessionDedupeKey('work', startedAt, entry.duration);
		if (existingKeys.has(key)) continue;
		const ok = await persistSessionToDb(userId, {
			timestamp: entry.timestamp,
			duration: entry.duration,
			sessionKind: 'work',
			taskId: null,
		});
		if (ok) {
			existingKeys.add(key);
			inserted = true;
		}
	}

	for (const entry of restLocal) {
		if (entry.duration <= 0) continue;
		const startedAt = sessionStartedAt(entry);
		const key = sessionDedupeKey('rest', startedAt, entry.duration);
		if (existingKeys.has(key)) continue;
		const ok = await persistSessionToDb(userId, {
			timestamp: entry.timestamp,
			duration: entry.duration,
			sessionKind: 'rest',
		});
		if (ok) {
			existingKeys.add(key);
			inserted = true;
		}
	}

	if (inserted) {
		notifySessionsUpdated();
	}
}

/** Local-only sessions for performance fallback when DB is empty. */
export function localSessionsInRange(startIso: string): SessionRow[] {
	const startMs = new Date(startIso).getTime();
	const rows: SessionRow[] = [];

	for (const entry of readLocalSessions(POMODORO_SESSIONS_KEY)) {
		if (entry.duration <= 0) continue;
		const startedAt = sessionStartedAt(entry);
		if (new Date(startedAt).getTime() < startMs) continue;
		rows.push({
			duration_seconds: entry.duration,
			session_kind: 'work',
			started_at: startedAt,
		});
	}

	for (const entry of readLocalSessions(POMODORO_REST_SESSIONS_KEY)) {
		if (entry.duration <= 0) continue;
		const startedAt = sessionStartedAt(entry);
		if (new Date(startedAt).getTime() < startMs) continue;
		rows.push({
			duration_seconds: entry.duration,
			session_kind: 'rest',
			started_at: startedAt,
		});
	}

	return rows;
}
