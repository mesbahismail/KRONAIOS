import type { SupabaseClient } from '@supabase/supabase-js';
import { routineItemsToInsertRows, type RoutineDbRow } from '@/lib/routineDb';
import type { RoutineItem } from '@/lib/routine';
import type { AiChatMessageImage, AiClientEffect } from '@/lib/ai/types';
import { createOpenAiImage } from '@/lib/ai/openaiImages';
import {
	resolveAiNavPage,
	viewNote,
	viewPage,
	viewProject,
	viewReminder,
	viewRoutine,
	viewTask,
	viewChallenge,
	type AiChatViewLink,
} from '@/lib/ai/viewLinks';

type ToolResult = {
	ok: boolean;
	summary: string;
	data?: unknown;
	/** Single deep link to the entity this tool created/updated. */
	view?: AiChatViewLink;
	/** Multiple deep links, for tools that touch more than one entity. */
	views?: AiChatViewLink[];
	/** Client-side side effects (theme change, navigation) to apply. */
	effects?: AiClientEffect[];
	/** Generated image to show on the assistant bubble. */
	image?: AiChatMessageImage;
};

async function addTaskToDailyChallenges(input: {
	db: SupabaseClient;
	userId: string;
	taskId: string;
	dateKey: string;
}): Promise<{ ok: true; challengeId: string } | { ok: false; error: string }> {
	const { db, userId, taskId, dateKey } = input;
	const { data: taskRow, error: taskError } = await db
		.from('tasks')
		.select('id')
		.eq('user_id', userId)
		.eq('id', taskId)
		.maybeSingle();
	if (taskError) return { ok: false, error: taskError.message };
	if (!taskRow) return { ok: false, error: 'Task not found.' };

	const { data: active, error: lookupError } = await db
		.from('daily_challenges')
		.select('id, task_ids')
		.eq('user_id', userId)
		.eq('challenge_date', dateKey)
		.eq('challenge_type', 'tasks')
		.eq('status', 'active')
		.order('created_at', { ascending: true })
		.limit(1)
		.maybeSingle();
	if (lookupError) return { ok: false, error: lookupError.message };

	if (active) {
		const currentIds = Array.isArray(active.task_ids)
			? (active.task_ids as string[])
			: [];
		const taskIds = currentIds.includes(taskId)
			? currentIds
			: [...currentIds, taskId];
		const { error } = await db
			.from('daily_challenges')
			.update({ task_ids: taskIds, target_value: taskIds.length })
			.eq('id', active.id)
			.eq('user_id', userId);
		return error
			? { ok: false, error: error.message }
			: { ok: true, challengeId: active.id };
	}

	const { count, error: countError } = await db
		.from('daily_challenges')
		.select('id', { count: 'exact', head: true })
		.eq('user_id', userId)
		.eq('challenge_date', dateKey)
		.neq('status', 'archived');
	if (countError) return { ok: false, error: countError.message };
	if ((count ?? 0) >= 3) {
		return {
			ok: false,
			error: 'Daily Challenges already has the maximum of 3 goals today.',
		};
	}

	const { data, error } = await db
		.from('daily_challenges')
		.insert({
			user_id: userId,
			title: 'Daily Challenges',
			challenge_type: 'tasks',
			target_value: 1,
			progress_value: 0,
			task_ids: [taskId],
			gift_key: 'pending',
			challenge_date: dateKey,
			status: 'active',
			repeat_daily: false,
		})
		.select('id')
		.single();
	return error || !data
		? {
				ok: false,
				error: error?.message ?? 'Could not create today’s challenge.',
			}
		: { ok: true, challengeId: data.id };
}

function asString(value: unknown): string {
	return typeof value === 'string' ? value.trim() : '';
}

function asNumber(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asStringArray(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((item) => (typeof item === 'string' ? item.trim() : ''))
		.filter(Boolean);
}

function asDayArray(value: unknown): number[] {
	if (!Array.isArray(value)) return [];
	return value
		.map((item) => (typeof item === 'number' ? item : Number(item)))
		.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
}

function parseHhmm(value: string): string | null {
	const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
	if (!m) return null;
	const h = Number(m[1]);
	const min = Number(m[2]);
	if (h < 0 || h > 23 || min < 0 || min > 59) return null;
	return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function addMinutes(hhmm: string, minutes: number): string {
	const [h, m] = hhmm.split(':').map(Number);
	const total = ((h ?? 0) * 60 + (m ?? 0) + minutes + 24 * 60) % (24 * 60);
	const nh = Math.floor(total / 60);
	const nm = total % 60;
	return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function generateRoutineActivities(input: {
	goal: string;
	wake: string;
	sleep: string;
}): RoutineItem[] {
	const wake = input.wake;
	const sleep = input.sleep;
	const goal = input.goal.toLowerCase();
	const deep = /deep|focus|work|code|study/.test(goal);
	const fitness = /gym|workout|run|fit|sport/.test(goal);

	const items: RoutineItem[] = [
		{ time: wake, endTime: addMinutes(wake, 30), activity: 'Morning start' },
	];
	if (fitness) {
		items.push({
			time: addMinutes(wake, 30),
			endTime: addMinutes(wake, 90),
			activity: 'Workout',
		});
	}
	items.push({
		time: addMinutes(wake, fitness ? 100 : 45),
		endTime: addMinutes(wake, fitness ? 160 : 105),
		activity: 'Breakfast / prepare',
	});
	items.push({
		time: addMinutes(wake, fitness ? 170 : 120),
		endTime: addMinutes(wake, fitness ? 290 : 240),
		activity: deep ? 'Deep work block' : 'Focus block',
	});
	items.push({
		time: addMinutes(wake, fitness ? 300 : 250),
		endTime: addMinutes(wake, fitness ? 360 : 310),
		activity: 'Lunch / break',
	});
	items.push({
		time: addMinutes(wake, fitness ? 370 : 320),
		endTime: addMinutes(wake, fitness ? 490 : 440),
		activity: deep ? 'Deep work block 2' : 'Afternoon work',
	});
	items.push({
		time: addMinutes(sleep, -90),
		endTime: addMinutes(sleep, -30),
		activity: 'Wind down',
	});
	items.push({
		time: addMinutes(sleep, -30),
		endTime: sleep,
		activity: 'Prepare for sleep',
	});
	return items;
}

async function findProject(
	db: SupabaseClient,
	userId: string,
	projectId?: string,
	projectName?: string,
): Promise<{ id: string; name: string } | null> {
	if (projectId) {
		const { data } = await db
			.from('projects')
			.select('id, name')
			.eq('user_id', userId)
			.eq('id', projectId)
			.maybeSingle();
		return data ? { id: data.id, name: data.name } : null;
	}
	if (!projectName) return null;
	const { data } = await db
		.from('projects')
		.select('id, name')
		.eq('user_id', userId)
		.ilike('name', `%${projectName}%`)
		.limit(5);
	if (!data?.length) return null;
	const exact = data.find(
		(row) => row.name.toLowerCase() === projectName.toLowerCase(),
	);
	const match = exact ?? data[0];
	return match ? { id: match.id, name: match.name } : null;
}

function normalizeNoteQuery(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^\p{L}\p{N}\s]/gu, ' ')
		.replace(/\b(the|my|a|an|note|notes)\b/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Higher is better. 0 = not a match. */
function scoreNoteTitle(title: string, query: string): number {
	const rawTitle = title.toLowerCase().trim();
	const rawQuery = query.toLowerCase().trim();
	const nTitle = normalizeNoteQuery(title);
	const nQuery = normalizeNoteQuery(query);
	if (!nQuery || !nTitle) return 0;

	if (rawTitle === rawQuery) return 100;
	if (nTitle === nQuery) return 95;
	if (nTitle.startsWith(`${nQuery} `) || nTitle.startsWith(nQuery)) return 85;
	if (rawTitle.startsWith(rawQuery)) return 80;

	const titleTokens = nTitle.split(' ').filter(Boolean);
	const queryTokens = nQuery.split(' ').filter(Boolean);
	const titleSet = new Set(titleTokens);
	if (queryTokens.length && queryTokens.every((tok) => titleSet.has(tok))) {
		// Prefer tighter titles (e.g. "Journal" over "Travel journal scrapbook").
		const extra = Math.max(0, titleTokens.length - queryTokens.length);
		return Math.max(55, 75 - extra * 5);
	}
	if (nTitle.includes(nQuery)) {
		const extra = Math.max(0, nTitle.length - nQuery.length);
		return Math.max(35, 50 - Math.min(15, Math.floor(extra / 4)));
	}
	if (queryTokens.length && queryTokens.every((tok) => nTitle.includes(tok))) {
		return 30;
	}
	return 0;
}

type NoteRow = { id: string; title: string; body: string };

/**
 * Resolve a note by id and/or title. Never picks an arbitrary fuzzy hit:
 * requires a strong title score, and fails closed when multiple notes tie.
 */
async function findNoteForAppend(
	db: SupabaseClient,
	userId: string,
	noteId?: string,
	noteTitle?: string,
): Promise<{ note: NoteRow } | { error: string }> {
	if (noteId) {
		const { data } = await db
			.from('notes')
			.select('id, title, body')
			.eq('user_id', userId)
			.eq('id', noteId)
			.maybeSingle();
		if (data) {
			// If a title was also given, reject id mismatches so a wrong/hallucinated
			// id cannot silently append to the wrong note.
			if (noteTitle) {
				const score = scoreNoteTitle(data.title, noteTitle);
				if (score < 55) {
					// Fall through to title search instead of trusting the bad id.
				} else {
					return { note: data };
				}
			} else {
				return { note: data };
			}
		} else if (!noteTitle) {
			return {
				error: 'That note id was not found. List notes and use an exact title.',
			};
		}
	}

	if (!noteTitle) {
		return { error: 'Provide note_title (preferred) or a valid note_id.' };
	}

	const { data: notes } = await db
		.from('notes')
		.select('id, title, body')
		.eq('user_id', userId)
		.order('updated_at', { ascending: false })
		.limit(80);

	if (!notes?.length) {
		return { error: 'You have no notes yet.' };
	}

	const ranked = notes
		.map((note) => ({ note, score: scoreNoteTitle(note.title, noteTitle) }))
		.filter((row) => row.score > 0)
		.sort((a, b) => {
			if (b.score !== a.score) return b.score - a.score;
			return a.note.title.length - b.note.title.length;
		});

	if (!ranked.length || ranked[0].score < 55) {
		const suggestions = notes
			.slice(0, 8)
			.map((n) => `"${n.title}"`)
			.join(', ');
		return {
			error: `Could not confidently match note "${noteTitle}". Closest titles: ${suggestions || 'none'}. Ask which note, or call list_workspace for notes.`,
		};
	}

	const best = ranked[0];
	const runnerUp = ranked[1];
	if (
		runnerUp &&
		runnerUp.score >= 55 &&
		best.score - runnerUp.score < 15 &&
		normalizeNoteQuery(best.note.title) !==
			normalizeNoteQuery(runnerUp.note.title)
	) {
		return {
			error: `Multiple notes match "${noteTitle}": "${best.note.title}" and "${runnerUp.note.title}". Ask which one.`,
		};
	}

	return { note: best.note };
}

async function saveRoutineForDays(
	db: SupabaseClient,
	userId: string,
	days: number[],
	items: RoutineItem[],
	title: string,
): Promise<ToolResult> {
	if (!days.length) {
		return { ok: false, summary: 'Select at least one weekday.' };
	}
	if (!items.length) {
		return { ok: false, summary: 'Routine needs at least one activity.' };
	}

	for (const day of days) {
		const { error: delError } = await db
			.from('routine')
			.delete()
			.eq('user_id', userId)
			.eq('day_of_week', day);
		if (delError) return { ok: false, summary: delError.message };

		const inserts = routineItemsToInsertRows(items, userId, day);
		if (inserts.length) {
			const { error } = await db.from('routine').insert(inserts);
			if (error) return { ok: false, summary: error.message };
		}

		const { error: scheduleError } = await db.from('routine_schedule').upsert(
			{
				user_id: userId,
				day_of_week: day,
				title: title.trim() || 'My routine',
			},
			{ onConflict: 'user_id,day_of_week' },
		);
		if (scheduleError) return { ok: false, summary: scheduleError.message };
	}

	const routineView = viewRoutine();
	return {
		ok: true,
		summary: `Saved routine "${title || 'My routine'}" for ${days.length} day(s) with ${items.length} activities.`,
		data: { days, activities: items },
		view: routineView,
		views: [routineView],
	};
}

export async function executeKronaAiTool(input: {
	db: SupabaseClient;
	userId: string;
	email?: string | null;
	name: string;
	argsJson: string;
	today?: string;
}): Promise<ToolResult> {
	let args: Record<string, unknown> = {};
	try {
		args = JSON.parse(input.argsJson || '{}') as Record<string, unknown>;
	} catch {
		return { ok: false, summary: 'Invalid tool arguments JSON.' };
	}

	const { db, userId, email } = input;

	switch (input.name) {
		case 'create_project': {
			const name = asString(args.name);
			if (!name) return { ok: false, summary: 'Project name is required.' };
			const deadline = asString(args.deadline) || null;
			const tasks = asStringArray(args.tasks);
			const { data, error } = await db
				.from('projects')
				.insert([
					{
						user_id: userId,
						name,
						deadline: deadline ? new Date(deadline).toISOString() : null,
						reminder: false,
					},
				])
				.select('id, name')
				.single();
			if (error || !data) {
				return {
					ok: false,
					summary: error?.message ?? 'Could not create project.',
				};
			}
			const createdTasks: { id: string; name: string }[] = [];
			for (const taskName of tasks) {
				const { data: task, error: taskError } = await db
					.from('tasks')
					.insert([
						{
							user_id: userId,
							project_id: data.id,
							name: taskName,
							status: 'pending',
							time_assigned_minutes: 0,
						},
					])
					.select('id, name')
					.single();
				if (!taskError && task) createdTasks.push(task);
			}
			const projectView = viewProject(data.id, data.name);
			return {
				ok: true,
				summary: `Created project "${data.name}"${
					createdTasks.length ? ` with ${createdTasks.length} task(s)` : ''
				}.`,
				data: {
					projectId: data.id,
					tasks: createdTasks.map((t) => t.name),
				},
				view: projectView,
				views: [
					projectView,
					...createdTasks.map((t) => viewTask(t.id, data.id, t.name)),
				],
			};
		}
		case 'create_task': {
			const name = asString(args.name);
			if (!name) return { ok: false, summary: 'Task name is required.' };
			const project = await findProject(
				db,
				userId,
				asString(args.project_id) || undefined,
				asString(args.project_name) || undefined,
			);
			const projectId = project?.id ?? null;
			const deadline = asString(args.deadline);
			const minutes = asNumber(args.time_assigned_minutes) ?? 0;
			const addToChallenges = Boolean(args.add_to_daily_challenges);
			const { data, error } = await db
				.from('tasks')
				.insert([
					{
						user_id: userId,
						project_id: projectId,
						name,
						status: 'pending',
						deadline: deadline ? new Date(deadline).toISOString() : null,
						time_assigned_minutes: Math.max(0, Math.round(minutes)),
						repeatable: false,
					},
				])
				.select('id, name, project_id')
				.single();
			if (error || !data) {
				return {
					ok: false,
					summary: error?.message ?? 'Could not create task.',
				};
			}
			const challengeResult = addToChallenges
				? await addTaskToDailyChallenges({
						db,
						userId,
						taskId: data.id,
						dateKey: input.today || new Date().toISOString().slice(0, 10),
					})
				: null;
			const taskView = viewTask(
				data.id,
				data.project_id ?? projectId,
				data.name,
			);
			const challengeView = challengeResult?.ok
				? viewChallenge(challengeResult.challengeId, 'Daily Challenges')
				: null;
			return {
				ok: true,
				summary: `Created task "${data.name}"${
					project ? ` in project "${project.name}"` : ''
				}${
					challengeResult?.ok
						? ' and added it to Daily Challenges'
						: challengeResult && !challengeResult.ok
							? `. The task was created, but Daily Challenges could not be updated: ${challengeResult.error}`
							: ''
				}.`,
				data: {
					...data,
					addedToDailyChallenges: challengeResult?.ok ?? false,
					challengeId: challengeResult?.ok
						? challengeResult.challengeId
						: undefined,
				},
				view: taskView,
				// The task row already deep-links into its project, so a separate
				// project row would just duplicate that destination.
				views: [taskView, ...(challengeView ? [challengeView] : [])],
			};
		}
		case 'assign_task_to_project': {
			const taskId = asString(args.task_id);
			const projectId = asString(args.project_id);
			if (!taskId || !projectId) {
				return { ok: false, summary: 'Task and project are required.' };
			}
			const [{ data: task }, { data: project }] = await Promise.all([
				db
					.from('tasks')
					.select('id, name')
					.eq('id', taskId)
					.eq('user_id', userId)
					.maybeSingle(),
				db
					.from('projects')
					.select('id, name')
					.eq('id', projectId)
					.eq('user_id', userId)
					.maybeSingle(),
			]);
			if (!task) return { ok: false, summary: 'Could not find that task.' };
			if (!project) {
				return { ok: false, summary: 'Could not find that project.' };
			}
			const { error } = await db
				.from('tasks')
				.update({ project_id: project.id })
				.eq('id', task.id)
				.eq('user_id', userId);
			if (error) return { ok: false, summary: error.message };
			return {
				ok: true,
				summary: `Assigned task "${task.name}" to project "${project.name}".`,
				data: {
					taskId: task.id,
					taskName: task.name,
					projectId: project.id,
					projectName: project.name,
				},
				view: viewTask(task.id, project.id, task.name),
				views: [
					viewTask(task.id, project.id, task.name),
					viewProject(project.id, project.name),
				],
			};
		}
		case 'create_note': {
			const title = asString(args.title) || 'Untitled';
			const body = asString(args.body);
			const { data, error } = await db
				.from('notes')
				.insert([{ user_id: userId, title, body }])
				.select('id, title')
				.single();
			if (error || !data) {
				return {
					ok: false,
					summary: error?.message ?? 'Could not create note.',
				};
			}
			const noteView = viewNote(data.id, data.title);
			return {
				ok: true,
				summary: `Created note "${data.title}".`,
				data,
				view: noteView,
				views: [noteView],
			};
		}
		case 'append_to_note': {
			const content = asString(args.content);
			if (!content) return { ok: false, summary: 'Content is required.' };
			const noteId = asString(args.note_id);
			const noteTitle = asString(args.note_title);
			const resolved = await findNoteForAppend(
				db,
				userId,
				noteId || undefined,
				noteTitle || undefined,
			);
			if ('error' in resolved) {
				return { ok: false, summary: resolved.error };
			}
			const note = resolved.note;
			const nextBody = note.body?.trim()
				? `${note.body.trimEnd()}\n\n${content}`
				: content;
			const { error } = await db
				.from('notes')
				.update({ body: nextBody })
				.eq('id', note.id)
				.eq('user_id', userId);
			if (error) return { ok: false, summary: error.message };
			const appendedNoteView = viewNote(note.id, note.title);
			return {
				ok: true,
				summary: `Appended content to note "${note.title}".`,
				data: { noteId: note.id, title: note.title },
				view: appendedNoteView,
				views: [appendedNoteView],
			};
		}
		case 'set_routine': {
			const days = asDayArray(args.days);
			const title = asString(args.title) || 'My routine';
			const rawActivities = Array.isArray(args.activities)
				? args.activities
				: [];
			const items: RoutineItem[] = [];
			for (const raw of rawActivities) {
				if (!raw || typeof raw !== 'object') continue;
				const row = raw as Record<string, unknown>;
				const name = asString(row.name);
				const start = parseHhmm(asString(row.start));
				if (!name || !start) continue;
				const end = parseHhmm(asString(row.end)) ?? addMinutes(start, 60);
				items.push({ time: start, endTime: end, activity: name });
			}
			return saveRoutineForDays(db, userId, days, items, title);
		}
		case 'generate_routine': {
			const goal = asString(args.goal) || 'balanced productive day';
			const days = asDayArray(args.days);
			const wake = parseHhmm(asString(args.wake_time)) ?? '07:00';
			const sleep = parseHhmm(asString(args.sleep_time)) ?? '23:00';
			const items = generateRoutineActivities({ goal, wake, sleep });
			return saveRoutineForDays(db, userId, days, items, `AI: ${goal}`);
		}
		case 'create_reminder': {
			const name = asString(args.name);
			const dueDate = asString(args.due_date);
			if (!name || !dueDate) {
				return {
					ok: false,
					summary: 'Reminder name and due_date are required.',
				};
			}
			const type = asString(args.type) || 'Personal';
			const occurrence = asString(args.occurrence) || 'Once';
			const { data, error } = await db
				.from('reminders')
				.insert([
					{
						user_id: userId,
						name,
						type,
						date_created: new Date().toISOString().slice(0, 10),
						due_date: dueDate,
						occurrence,
					},
				])
				.select('id, name')
				.single();
			if (error || !data) {
				return {
					ok: false,
					summary: error?.message ?? 'Could not create reminder.',
				};
			}
			const reminderView = viewReminder(data.id, data.name);
			return {
				ok: true,
				summary: `Created reminder "${data.name}" for ${dueDate}.`,
				data,
				view: reminderView,
				views: [reminderView],
			};
		}
		case 'list_workspace': {
			const include = asStringArray(args.include);
			const want = (key: string) =>
				include.length === 0 || include.includes(key);
			const snapshot: Record<string, unknown> = {};
			const views: AiChatViewLink[] = [];
			const MAX_VIEWS_PER_CATEGORY = 5;
			if (want('projects')) {
				const { data } = await db
					.from('projects')
					.select('id, name, deadline')
					.eq('user_id', userId)
					.order('updated_at', { ascending: false })
					.limit(20);
				snapshot.projects = data ?? [];
				for (const project of (data ?? []).slice(0, MAX_VIEWS_PER_CATEGORY)) {
					views.push(viewProject(project.id, project.name));
				}
			}
			if (want('tasks')) {
				const { data } = await db
					.from('tasks')
					.select('id, name, status, project_id, deadline')
					.eq('user_id', userId)
					.order('updated_at', { ascending: false })
					.limit(30);
				snapshot.tasks = data ?? [];
				for (const task of (data ?? []).slice(0, MAX_VIEWS_PER_CATEGORY)) {
					views.push(viewTask(task.id, task.project_id, task.name));
				}
			}
			if (want('notes')) {
				const { data } = await db
					.from('notes')
					.select('id, title, updated_at')
					.eq('user_id', userId)
					.order('updated_at', { ascending: false })
					.limit(20);
				snapshot.notes = data ?? [];
				for (const note of (data ?? []).slice(0, MAX_VIEWS_PER_CATEGORY)) {
					views.push(viewNote(note.id, note.title));
				}
			}
			if (want('routine')) {
				const { data } = await db
					.from('routine')
					.select(
						'activity_name, activity_start_time, activity_end_time, day_of_week',
					)
					.eq('user_id', userId)
					.order('activity_start_time', { ascending: true })
					.limit(80);
				snapshot.routine = (data ?? []) as RoutineDbRow[];
				if (data?.length) views.push(viewRoutine());
			}
			if (want('reminders')) {
				const { data } = await db
					.from('reminders')
					.select('id, name, type, due_date, occurrence')
					.eq('user_id', userId)
					.order('due_date', { ascending: true })
					.limit(20);
				snapshot.reminders = data ?? [];
				for (const reminder of (data ?? []).slice(0, MAX_VIEWS_PER_CATEGORY)) {
					views.push(viewReminder(reminder.id, reminder.name));
				}
			}
			return {
				ok: true,
				summary: 'Loaded workspace snapshot.',
				data: snapshot,
				views,
			};
		}
		case 'set_theme': {
			const requested = asString(args.mode).toLowerCase();
			const allowed = new Set([
				'light',
				'dark',
				'toggle',
				'winter',
				'autumn',
				'spring',
				'summer',
			]);
			if (!allowed.has(requested)) {
				return {
					ok: false,
					summary:
						'Theme must be winter, autumn, spring, summer, light, dark, or toggle.',
				};
			}
			return {
				ok: true,
				summary:
					requested === 'toggle'
						? 'Toggled the theme.'
						: `Switched to ${requested} theme.`,
				data: { mode: requested },
				effects: [
					{
						type: 'theme',
						mode: requested as Extract<
							AiClientEffect,
							{ type: 'theme' }
						>['mode'],
					},
				],
			};
		}
		case 'navigate_app': {
			const requested = resolveAiNavPage(asString(args.page));
			if (!requested) {
				return { ok: false, summary: 'Unknown page to navigate to.' };
			}
			const page = viewPage(requested);
			return {
				ok: true,
				summary: `Opened ${page.title}.`,
				data: { page: requested, href: page.href },
				view: page,
				views: [page],
				effects: [{ type: 'navigate', href: page.href }],
			};
		}
		case 'generate_image': {
			const prompt = asString(args.prompt);
			if (!prompt) {
				return { ok: false, summary: 'Image prompt is required.' };
			}
			try {
				const image = await createOpenAiImage({ prompt });
				const name = prompt.slice(0, 80) || 'Generated image';
				return {
					ok: true,
					summary: `Generated image for "${name}"`,
					image: { name, src: image.dataUrl },
				};
			} catch (err) {
				const detail =
					err instanceof Error ? err.message : 'Could not generate image.';
				return {
					ok: false,
					summary: `Could not generate image: ${detail}`,
					data: {
						image_failed: true,
						reason: detail,
						guidance:
							'Do not claim you will try again unless you call generate_image with a safer prompt. Prefer delivering useful ad copy text, and optionally one safer image retry without logos, trademarks, or real people.',
					},
				};
			}
		}
		case 'remember_preference': {
			const preference = asString(args.preference);
			if (!preference) {
				return { ok: false, summary: 'Preference text is required.' };
			}
			const replaceAll = Boolean(args.replace_all);
			const { data: personal } = await db
				.from('personal')
				.select('app_settings')
				.eq('user_id', userId)
				.maybeSingle();
			const currentSettings =
				personal?.app_settings && typeof personal.app_settings === 'object'
					? (personal.app_settings as Record<string, unknown>)
					: {};
			const currentAi =
				currentSettings.ai && typeof currentSettings.ai === 'object'
					? (currentSettings.ai as Record<string, unknown>)
					: {};
			const existing =
				typeof currentAi.preferences === 'string'
					? currentAi.preferences.trim()
					: '';
			const nextPreferences = replaceAll
				? preference
				: existing
					? `${existing}\n- ${preference}`
					: preference;
			const nextSettings = {
				...currentSettings,
				ai: { ...currentAi, preferences: nextPreferences },
			};
			const { error } = await db.from('personal').upsert(
				{
					user_id: userId,
					email_address: email ?? '',
					app_settings: nextSettings,
				},
				{ onConflict: 'user_id' },
			);
			if (error) {
				return { ok: false, summary: error.message };
			}
			return {
				ok: true,
				summary: 'Saved preference for future chats.',
				data: { preferences: nextPreferences },
			};
		}
		default:
			return { ok: false, summary: `Unknown tool: ${input.name}` };
	}
}
