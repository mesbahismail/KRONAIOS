import type { SupabaseClient } from '@supabase/supabase-js';

const MAX_ATTACHED_PROJECTS = 3;
const MAX_TASKS_PER_PROJECT = 40;

/** Custom MIME for dragging Krona project folders onto AI chat. */
export const KRONA_PROJECT_DRAG_MIME = 'application/x-krona-project';

export type AiAttachedFolderRef = {
	projectId: string;
	name: string;
};

export type KronaProjectDragPayload = {
	id: string;
	name: string;
};

export function setKronaProjectDragData(
	dataTransfer: DataTransfer,
	project: KronaProjectDragPayload,
): void {
	const payload = JSON.stringify({
		id: project.id,
		name: project.name.trim() || 'Untitled project',
	});
	dataTransfer.setData(KRONA_PROJECT_DRAG_MIME, payload);
	dataTransfer.setData('text/plain', `krona-project:${project.id}`);
	dataTransfer.effectAllowed = 'copy';
}

export function dataTransferHasKronaProject(dataTransfer: DataTransfer): boolean {
	const types = Array.from(dataTransfer.types ?? []);
	return types.some(
		(type) =>
			type === KRONA_PROJECT_DRAG_MIME ||
			type.toLowerCase() === KRONA_PROJECT_DRAG_MIME,
	);
}

export function parseKronaProjectDragData(
	dataTransfer: DataTransfer,
): KronaProjectDragPayload | null {
	const raw =
		dataTransfer.getData(KRONA_PROJECT_DRAG_MIME) ||
		dataTransfer.getData(KRONA_PROJECT_DRAG_MIME.toLowerCase());
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as { id?: unknown; name?: unknown };
		const id = typeof parsed.id === 'string' ? parsed.id.trim() : '';
		if (!id) return null;
		const name =
			typeof parsed.name === 'string' && parsed.name.trim()
				? parsed.name.trim()
				: 'Untitled project';
		return { id, name };
	} catch {
		return null;
	}
}

/**
 * Build a compact text block describing attached project "folders" for the
 * system prompt — tasks + deadlines only (no huge dumps).
 */
export async function buildAttachedFoldersContext(
	db: SupabaseClient,
	userId: string,
	projectIds: string[],
): Promise<string> {
	const ids = Array.from(
		new Set(
			projectIds
				.map((id) => (typeof id === 'string' ? id.trim() : ''))
				.filter(Boolean),
		),
	).slice(0, MAX_ATTACHED_PROJECTS);

	if (!ids.length) return '';

	const { data: projects } = await db
		.from('projects')
		.select('id, name, deadline')
		.eq('user_id', userId)
		.in('id', ids);

	if (!projects?.length) return '';

	const { data: tasks } = await db
		.from('tasks')
		.select('id, name, status, project_id, deadline')
		.eq('user_id', userId)
		.in('project_id', ids)
		.order('updated_at', { ascending: false })
		.limit(MAX_ATTACHED_PROJECTS * MAX_TASKS_PER_PROJECT);

	const byProject = new Map<string, NonNullable<typeof tasks>>();
	for (const task of tasks ?? []) {
		const list = byProject.get(task.project_id) ?? [];
		if (list.length < MAX_TASKS_PER_PROJECT) {
			list.push(task);
			byProject.set(task.project_id, list);
		}
	}

	const blocks: string[] = [
		'Attached folders (user pinned these projects as reference for this turn). Prefer them when answering. Use their real names/ids with tools.',
	];

	for (const project of projects) {
		const projectTasks = byProject.get(project.id) ?? [];
		const deadline = project.deadline
			? ` deadline ${String(project.deadline).slice(0, 10)}`
			: '';
		blocks.push(`Folder "${project.name}" (project_id ${project.id})${deadline}:`);
		if (!projectTasks.length) {
			blocks.push('- (no tasks yet)');
			continue;
		}
		for (const task of projectTasks) {
			const due = task.deadline
				? ` due ${String(task.deadline).slice(0, 10)}`
				: '';
			blocks.push(
				`- [${task.status || 'open'}] ${task.name}${due} (task_id ${task.id})`,
			);
		}
	}

	return blocks.join('\n');
}

export function parseAttachedProjectIds(raw: unknown): string[] {
	if (!raw || typeof raw !== 'object') return [];
	const context = raw as { projectIds?: unknown };
	if (!Array.isArray(context.projectIds)) return [];
	return context.projectIds
		.map((id) => (typeof id === 'string' ? id.trim() : ''))
		.filter(Boolean)
		.slice(0, MAX_ATTACHED_PROJECTS);
}

export { MAX_ATTACHED_PROJECTS };
