import { isTaskDone } from '@/lib/performanceMetrics';
import { localDateKey } from '@/lib/localDate';

type TaskRow = {
	status?: string | null;
	completed_at?: string | null;
	updated_at?: string;
};

/** Tasks marked done with `completed_at` (fallback: `updated_at`) on the local calendar day. */
export function countTasksFinishedOnDay(tasks: TaskRow[], day: Date): number {
	const key = localDateKey(day);
	return tasks.filter((task) => {
		if (!isTaskDone(task)) return false;
		const stamp = task.completed_at || task.updated_at;
		if (!stamp) return false;
		return localDateKey(new Date(stamp)) === key;
	}).length;
}
