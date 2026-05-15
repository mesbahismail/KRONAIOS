import { supabase } from '@/lib/supabaseClient';

/** Create a reminders row linked to a task deadline. */
export async function createReminderForTask(
	userId: string,
	taskName: string,
	deadline: Date,
): Promise<void> {
	await supabase.from('reminders').insert({
		user_id: userId,
		name: taskName,
		type: 'task',
		date_created: new Date().toISOString().slice(0, 10),
		due_date: deadline.toISOString(),
		occurrence: 'none',
	});
}
