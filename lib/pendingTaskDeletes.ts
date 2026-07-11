/** In-memory set of task ids staged for delete (undo window / in-flight commit). */
const pendingTaskDeleteIds = new Set<string>();

export function markTaskDeletePending(taskId: string) {
	if (!taskId) return;
	pendingTaskDeleteIds.add(taskId);
}

export function clearTaskDeletePending(taskId: string) {
	if (!taskId) return;
	pendingTaskDeleteIds.delete(taskId);
}

export function isTaskDeletePending(taskId: string): boolean {
	return Boolean(taskId) && pendingTaskDeleteIds.has(taskId);
}

export function filterOutPendingTaskDeletes<T extends { id?: string | null }>(
	tasks: T[],
): T[] {
	if (pendingTaskDeleteIds.size === 0) return tasks;
	return tasks.filter((task) => !task.id || !pendingTaskDeleteIds.has(task.id));
}
