import { isTaskDone } from '@/lib/performanceMetrics';
import { localDateKey } from '@/lib/localDate';

type TaskRow = {
	status?: string | null;
	updated_at?: string;
};

/** Tasks marked done with `updated_at` on the local calendar day. */
export function countTasksFinishedOnDay(tasks: TaskRow[], day: Date): number {
	const key = localDateKey(day);
	return tasks.filter((task) => {
		if (!isTaskDone(task)) return false;
		if (!task.updated_at) return false;
		return localDateKey(new Date(task.updated_at)) === key;
	}).length;
}
