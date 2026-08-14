import { supabase } from '@/lib/supabaseClient';
import { notifyTasksUpdated } from '@/lib/kronaDataEvents';
import {
	attachProjectIdsToGroups,
	parseChecklistGroups,
	type ChecklistGroup,
} from '@/lib/notes';
import { shouldHideDeletedTask, wasTaskNameRecentlyDeleted } from '@/lib/pendingTaskDeletes';

async function getUserId(): Promise<string | null> {
	const { data } = await supabase.auth.getUser();
	return data.user?.id ?? null;
}

/** Link note project cards to DB rows by matching project name. */
export async function resolveProjectIdsInNoteBody(body: string): Promise<string> {
	const groups = parseChecklistGroups(body);
	const unresolved = groups.filter(
		(group) => group.projectName && !group.projectId && !group.noteOnly,
	);
	if (unresolved.length === 0) return body;

	const userId = await getUserId();
	if (!userId) return body;

	const { data: projectRows } = await supabase
		.from('projects')
		.select('id, name')
		.eq('user_id', userId);

	if (!projectRows?.length) return body;

	const links: Record<string, string> = {};
	for (const group of unresolved) {
		const name = group.projectName!.trim().toLowerCase();
		const match = projectRows.find(
			(row) => row.name.trim().toLowerCase() === name,
		);
		if (match) {
			links[group.projectName!] = match.id;
		}
	}

	return attachProjectIdsToGroups(body, links);
}

/** Push a linked note project card to the projects table + tasks. */
export async function syncProjectGroupToDb(
	group: ChecklistGroup,
): Promise<void> {
	if (!group.projectId || !group.projectName?.trim()) return;

	const userId = await getUserId();
	if (!userId) return;

	const projectId = group.projectId;
	const projectName = group.projectName.trim();

	await supabase
		.from('projects')
		.update({ name: projectName })
		.eq('id', projectId)
		.eq('user_id', userId);

	const { data: dbTasks } = await supabase
		.from('tasks')
		.select('id, name, status')
		.eq('project_id', projectId)
		.eq('user_id', userId);

	const dbByName = new Map(
		(dbTasks ?? [])
			.filter((task) => !shouldHideDeletedTask(task.id))
			.map((task) => [task.name.trim().toLowerCase(), task]),
	);

	for (const item of group.items) {
		const taskName = item.text.trim();
		if (!taskName) continue;

		const key = taskName.toLowerCase();
		const existing = dbByName.get(key);
		const status = item.checked ? 'done' : 'pending';

		if (!existing) {
			if (wasTaskNameRecentlyDeleted(projectId, taskName)) {
				continue;
			}
			const { data: inserted } = await supabase
				.from('tasks')
				.insert({
					user_id: userId,
					project_id: projectId,
					name: taskName,
					status,
					completed_at: status === 'done' ? new Date().toISOString() : null,
					schedule_mode: 'manual',
					time_assigned_minutes:
						item.assignedHours != null && item.assignedHours > 0
							? Math.round(item.assignedHours * 60)
							: 0,
					daily_goal_minutes: 0,
				})
				.select('id, name, status')
				.single();
			if (inserted) {
				dbByName.set(key, inserted);
			}
			continue;
		}

		if (shouldHideDeletedTask(existing.id)) {
			continue;
		}

		const updates: {
			name?: string;
			status?: string;
			completed_at?: string | null;
		} = {};
		if (existing.name !== taskName) updates.name = taskName;
		if (existing.status !== status) {
			updates.status = status;
			updates.completed_at = status === 'done' ? new Date().toISOString() : null;
		}

		if (Object.keys(updates).length > 0) {
			await supabase.from('tasks').update(updates).eq('id', existing.id);
			dbByName.set(key, { ...existing, ...updates });
		}
	}

	notifyTasksUpdated();
}

export async function syncAllProjectGroupsInNote(body: string): Promise<void> {
	const groups = parseChecklistGroups(body).filter((group) => group.projectId);
	await Promise.all(groups.map((group) => syncProjectGroupToDb(group)));
}
