import type { SupabaseClient } from '@supabase/supabase-js';
import type { AiChatMessageImage, AiClientEffect } from '@/lib/ai/types';
import { createOpenAiImage } from '@/lib/ai/openaiImages';
import {
	resolveAiNavPage,
	viewPage,
	viewProject,
	viewReminder,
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
			return {
				ok: false,
				summary: 'Notes are no longer available in Krona.',
			};
		}
		case 'append_to_note': {
			return {
				ok: false,
				summary: 'Notes are no longer available in Krona.',
			};
		}
		case 'set_routine': {
			return {
				ok: false,
				summary: 'Routines are no longer available in Krona.',
			};
		}
		case 'generate_routine': {
			return {
				ok: false,
				summary: 'Routines are no longer available in Krona.',
			};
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
