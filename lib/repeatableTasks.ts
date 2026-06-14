import { localDateKey } from '@/lib/localDate';
import { notifyTasksUpdated } from '@/lib/kronaDataEvents';
import { supabase } from '@/lib/supabaseClient';

export type RepeatableTaskOption = {
	id: string;
	name: string;
};

/** Reset repeatable tasks that were completed on a previous calendar day. */
export async function resetStaleRepeatableTasks(userId: string): Promise<number> {
	const todayKey = localDateKey();
	const { data: rows, error } = await supabase
		.from('tasks')
		.select('id, updated_at')
		.eq('user_id', userId)
		.eq('repeatable', true)
		.eq('status', 'done');

	if (error || !rows?.length) return 0;

	const staleIds = rows
		.filter((row) => localDateKey(new Date(row.updated_at)) < todayKey)
		.map((row) => row.id);

	if (staleIds.length === 0) return 0;

	const { error: updateError } = await supabase
		.from('tasks')
		.update({ status: 'pending' })
		.in('id', staleIds)
		.eq('user_id', userId);

	if (updateError) {
		console.warn('[repeatableTasks] reset failed:', updateError.message);
		return 0;
	}

	notifyTasksUpdated();
	return staleIds.length;
}

export async function fetchRepeatableTasks(
	userId: string,
): Promise<RepeatableTaskOption[]> {
	const { data, error } = await supabase
		.from('tasks')
		.select('id, name')
		.eq('user_id', userId)
		.eq('repeatable', true)
		.order('name', { ascending: true });

	if (error) {
		console.warn('[repeatableTasks] fetch failed:', error.message);
		return [];
	}

	return (data ?? []).map((row) => ({
		id: row.id as string,
		name: row.name as string,
	}));
}
