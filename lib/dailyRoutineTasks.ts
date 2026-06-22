import { notifyTasksUpdated } from '@/lib/kronaDataEvents';
import { supabase } from '@/lib/supabaseClient';

export const DAILY_ROUTINE_PROJECT_NAME = 'Daily Routine';

export type DailyRoutineTaskOption = {
	id: string;
	name: string;
};

export async function ensureDailyRoutineProject(userId: string): Promise<string | null> {
	const { data: existing, error: existingError } = await supabase
		.from('projects')
		.select('id')
		.eq('user_id', userId)
		.ilike('name', DAILY_ROUTINE_PROJECT_NAME)
		.maybeSingle();

	if (existingError) {
		console.warn('[dailyRoutine] project lookup failed:', existingError.message);
		return null;
	}
	if (existing?.id) return existing.id as string;

	const { data: created, error: createError } = await supabase
		.from('projects')
		.insert({ user_id: userId, name: DAILY_ROUTINE_PROJECT_NAME })
		.select('id')
		.single();

	if (createError || !created?.id) {
		console.warn('[dailyRoutine] project create failed:', createError?.message);
		return null;
	}

	return created.id as string;
}

export async function fetchDailyRoutineTasks(
	userId: string,
): Promise<DailyRoutineTaskOption[]> {
	const projectId = await ensureDailyRoutineProject(userId);
	if (!projectId) return [];

	const { data, error } = await supabase
		.from('tasks')
		.select('id, name')
		.eq('user_id', userId)
		.eq('project_id', projectId)
		.order('name', { ascending: true });

	if (error) {
		console.warn('[dailyRoutine] fetch tasks failed:', error.message);
		return [];
	}

	return (data ?? []).map((row) => ({
		id: row.id as string,
		name: row.name as string,
	}));
}

export async function createDailyRoutineTask(
	userId: string,
	name: string,
): Promise<DailyRoutineTaskOption | null> {
	const trimmed = name.trim();
	if (!trimmed) return null;

	const projectId = await ensureDailyRoutineProject(userId);
	if (!projectId) return null;

	const { data: existing, error: existingError } = await supabase
		.from('tasks')
		.select('id, name')
		.eq('user_id', userId)
		.eq('project_id', projectId)
		.ilike('name', trimmed)
		.maybeSingle();

	if (existingError) {
		console.warn('[dailyRoutine] task lookup failed:', existingError.message);
		return null;
	}

	if (existing?.id) {
		return { id: existing.id as string, name: existing.name as string };
	}

	const { data: created, error } = await supabase
		.from('tasks')
		.insert({
			user_id: userId,
			project_id: projectId,
			name: trimmed,
			status: 'pending',
			schedule_mode: 'manual',
			time_assigned_minutes: 0,
			daily_goal_minutes: 0,
			repeatable: true,
		})
		.select('id, name')
		.single();

	if (error || !created?.id) {
		console.warn('[dailyRoutine] create task failed:', error?.message);
		return null;
	}

	notifyTasksUpdated();
	return { id: created.id as string, name: created.name as string };
}
