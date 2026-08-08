import type { SupabaseClient } from '@supabase/supabase-js';
import { localDateKey } from '@/lib/localDate';
import { notifyTasksUpdated } from '@/lib/kronaDataEvents';
import { supabase as browserSupabase } from '@/lib/supabaseClient';

/**
 * Reset repeatable tasks completed on a previous local calendar day
 * back to pending (new day starts at local midnight).
 */
export async function resetStaleRepeatableTasks(
	userId: string,
	client: SupabaseClient = browserSupabase,
	options?: { notify?: boolean },
): Promise<number> {
	const todayKey = localDateKey();
	const { data: rows, error } = await client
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

	const { error: updateError } = await client
		.from('tasks')
		.update({ status: 'pending' })
		.in('id', staleIds)
		.eq('user_id', userId);

	if (updateError) {
		console.warn('[repeatableTasks] reset failed:', updateError.message);
		return 0;
	}

	if (options?.notify !== false && typeof window !== 'undefined') {
		notifyTasksUpdated();
	}
	return staleIds.length;
}
