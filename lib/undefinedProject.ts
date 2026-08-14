import { supabase } from '@/lib/supabaseClient';

export const UNDEFINED_PROJECT_NAME = 'Undefined';

export function isUndefinedProjectName(name: string | null | undefined): boolean {
	return String(name ?? '').trim().toLocaleLowerCase() === 'undefined';
}

/** Keep Undefined after every other project, preserving the relative order of the rest. */
export function compareUndefinedProjectLast(
	aName: string | null | undefined,
	bName: string | null | undefined,
): number {
	const aUndefined = isUndefinedProjectName(aName);
	const bUndefined = isUndefinedProjectName(bName);
	if (aUndefined === bUndefined) return 0;
	return aUndefined ? 1 : -1;
}

async function findUndefinedProjectId(userId: string): Promise<string | null> {
	const { data, error } = await supabase
		.from('projects')
		.select('id,name')
		.eq('user_id', userId);
	if (error) return null;
	const match = (data ?? []).find((project) =>
		isUndefinedProjectName(project.name),
	);
	return match?.id ? String(match.id) : null;
}

/**
 * Return the user's one real "Undefined" project, creating it when absent.
 * The DB partial unique index prevents concurrent creates from making duplicates.
 */
export async function ensureUndefinedProject(
	userId: string,
): Promise<string | null> {
	const existingId = await findUndefinedProjectId(userId);
	if (existingId) return existingId;

	const { data, error } = await supabase
		.from('projects')
		.insert({
			user_id: userId,
			name: UNDEFINED_PROJECT_NAME,
		})
		.select('id')
		.single();

	if (!error && data?.id) return String(data.id);

	// Another task creation may have won the race against the unique index.
	if (error?.code === '23505') {
		return findUndefinedProjectId(userId);
	}
	return null;
}
