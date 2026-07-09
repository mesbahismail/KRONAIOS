import { notifyRemindersUpdated, notifyTasksUpdated } from '@/lib/kronaDataEvents';
import { supabase } from '@/lib/supabaseClient';

export { TASK_DELETE_UNDO_MS as PROJECT_DELETE_UNDO_MS } from '@/lib/taskDeleteCommit';

/** Permanently delete a project row (tasks keep rows with project_id set null). */
export async function commitProjectDeleteToServer(
	userId: string,
	projectId: string,
): Promise<boolean> {
	const { error } = await supabase
		.from('projects')
		.delete()
		.eq('id', projectId)
		.eq('user_id', userId);

	if (error) return false;

	notifyTasksUpdated();
	notifyRemindersUpdated();
	return true;
}
