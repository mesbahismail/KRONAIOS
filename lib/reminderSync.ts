import { supabase } from '@/lib/supabaseClient';
import { notifyRemindersUpdated } from '@/lib/kronaDataEvents';

function todayDateKey(): string {
	return new Date().toISOString().slice(0, 10);
}

function deadlineIso(deadline: Date | string): string {
	return typeof deadline === 'string' ? deadline : deadline.toISOString();
}

/** Build a /projects URL that opens a project and optionally highlights a task. */
export function projectsDeepLink(projectId: string, taskId?: string | null): string {
	const params = new URLSearchParams({ project: projectId });
	if (taskId) params.set('task', taskId);
	return `/projects?${params.toString()}`;
}

/** Create or update a reminder row linked to a task deadline. */
export async function upsertReminderForTask(
	userId: string,
	input: {
		taskId: string;
		projectId?: string | null;
		name: string;
		deadline: Date | string;
	},
): Promise<void> {
	const { data: existing } = await supabase
		.from('reminders')
		.select('id')
		.eq('user_id', userId)
		.eq('task_id', input.taskId)
		.maybeSingle();

	const payload = {
		name: input.name,
		type: 'task',
		due_date: deadlineIso(input.deadline),
		date_created: todayDateKey(),
		occurrence: 'none' as const,
		task_id: input.taskId,
		project_id: input.projectId ?? null,
	};

	if (existing?.id) {
		const { error } = await supabase
			.from('reminders')
			.update(payload)
			.eq('id', existing.id)
			.eq('user_id', userId);
		if (error) throw new Error(error.message);
		return;
	}

	const { error } = await supabase.from('reminders').insert({
		user_id: userId,
		...payload,
	});
	if (error) throw new Error(error.message);
}

/** Create or update a reminder row linked to a project deadline. */
export async function upsertReminderForProject(
	userId: string,
	input: {
		projectId: string;
		name: string;
		deadline: Date | string;
	},
): Promise<void> {
	const { data: existing } = await supabase
		.from('reminders')
		.select('id')
		.eq('user_id', userId)
		.eq('project_id', input.projectId)
		.is('task_id', null)
		.maybeSingle();

	const payload = {
		name: input.name,
		type: 'project',
		due_date: deadlineIso(input.deadline),
		date_created: todayDateKey(),
		occurrence: 'none' as const,
		project_id: input.projectId,
		task_id: null,
	};

	if (existing?.id) {
		const { error } = await supabase
			.from('reminders')
			.update(payload)
			.eq('id', existing.id)
			.eq('user_id', userId);
		if (error) throw new Error(error.message);
		return;
	}

	const { error } = await supabase.from('reminders').insert({
		user_id: userId,
		...payload,
	});
	if (error) throw new Error(error.message);
}

/** Remove reminders tied to a deleted or deadline-cleared task. */
export async function deleteRemindersForTask(
	userId: string,
	taskId: string,
): Promise<void> {
	const { error } = await supabase
		.from('reminders')
		.delete()
		.eq('user_id', userId)
		.eq('task_id', taskId);
	if (error) throw new Error(error.message);
}

/** Remove project-level reminders (not task-linked). */
export async function deleteRemindersForProject(
	userId: string,
	projectId: string,
): Promise<void> {
	const { error } = await supabase
		.from('reminders')
		.delete()
		.eq('user_id', userId)
		.eq('project_id', projectId)
		.is('task_id', null);
	if (error) throw new Error(error.message);
}

/** Sync task reminder when deadline changes on projects/dashboard. */
export async function syncTaskDeadlineReminder(
	userId: string,
	input: {
		taskId: string;
		projectId?: string | null;
		name: string;
		deadline: Date | string | null;
		scheduleMode?: string | null;
	},
): Promise<void> {
	const hasDeadline =
		input.scheduleMode !== 'manual' &&
		input.deadline != null &&
		!Number.isNaN(new Date(input.deadline).getTime());

	if (hasDeadline) {
		await upsertReminderForTask(userId, {
			taskId: input.taskId,
			projectId: input.projectId,
			name: input.name,
			deadline: input.deadline!,
		});
	} else {
		await deleteRemindersForTask(userId, input.taskId);
	}
	notifyRemindersUpdated();
}

/** Sync project reminder when deadline/reminder flag changes. */
export async function syncProjectDeadlineReminder(
	userId: string,
	input: {
		projectId: string;
		name: string;
		deadline: Date | string | null;
		reminderEnabled: boolean;
	},
): Promise<void> {
	const hasDeadline =
		input.reminderEnabled &&
		input.deadline != null &&
		!Number.isNaN(new Date(input.deadline).getTime());

	if (hasDeadline) {
		await upsertReminderForProject(userId, {
			projectId: input.projectId,
			name: input.name,
			deadline: input.deadline!,
		});
	} else {
		await deleteRemindersForProject(userId, input.projectId);
	}
	notifyRemindersUpdated();
}

/** Rename linked reminders after task/project name edits. */
export async function renameTaskReminder(
	userId: string,
	taskId: string,
	name: string,
): Promise<void> {
	await supabase
		.from('reminders')
		.update({ name })
		.eq('user_id', userId)
		.eq('task_id', taskId);
	notifyRemindersUpdated();
}

export async function renameProjectReminder(
	userId: string,
	projectId: string,
	name: string,
): Promise<void> {
	await supabase
		.from('reminders')
		.update({ name })
		.eq('user_id', userId)
		.eq('project_id', projectId)
		.is('task_id', null);
	notifyRemindersUpdated();
}
