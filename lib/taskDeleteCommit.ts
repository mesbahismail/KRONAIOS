import { removeTaskFromTodayDailyChallenges } from '@/lib/challenges';
import {
	notifyChallengesSyncNow,
	notifyRemindersUpdated,
	notifyTasksUpdated,
} from '@/lib/kronaDataEvents';
import {
	clearTaskDeletePending,
	markTaskDeletePending,
} from '@/lib/pendingTaskDeletes';
import { deleteRemindersForTask } from '@/lib/reminderSync';
import { persistSelectedTimerTask } from '@/lib/selectedTimerTask';
import { clearTaskPrioritized } from '@/lib/taskPriority';
import { supabase } from '@/lib/supabaseClient';

export const TASK_DELETE_UNDO_MS = 5000;

export type TaskDeleteCommitInput = {
	userId: string;
	taskId: string;
	wasPrioritized?: boolean;
	wasSelectedForTimer?: boolean;
};

/** Permanently delete a task and related reminders/challenge links. */
export async function commitTaskDeleteToServer(
	input: TaskDeleteCommitInput,
	committedIds?: Set<string>,
): Promise<boolean> {
	if (!input.taskId) return false;
	if (committedIds?.has(input.taskId)) return true;

	markTaskDeletePending(input.taskId);

	if (input.wasPrioritized) {
		clearTaskPrioritized(input.taskId);
	}
	if (input.wasSelectedForTimer) {
		try {
			persistSelectedTimerTask(null, null);
		} catch {
			/* ignore */
		}
	}

	try {
		await deleteRemindersForTask(input.userId, input.taskId);
	} catch {
		/* ignore */
	}

	const { error } = await supabase
		.from('tasks')
		.delete()
		.eq('id', input.taskId)
		.eq('user_id', input.userId);

	if (error) {
		// Keep pending so refetches do not resurrect the row while we still intend delete.
		return false;
	}

	committedIds?.add(input.taskId);
	clearTaskDeletePending(input.taskId);
	await removeTaskFromTodayDailyChallenges(input.taskId);
	notifyTasksUpdated();
	notifyRemindersUpdated();
	notifyChallengesSyncNow();
	return true;
}
