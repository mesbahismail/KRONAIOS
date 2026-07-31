import type { PostgrestError } from '@supabase/supabase-js';

const REMINDER_BASE_SELECT =
	'id, name, type, date_created, due_date, occurrence, task_id, project_id, sort_order, tasks(project_id)';

export const REMINDER_EXTENDED_SELECT = `${REMINDER_BASE_SELECT.replace(
	', tasks(project_id)',
	'',
)}, subscription_value, vacation_end_date, tasks(project_id)`;

export const REMINDER_SCHEMA_MIGRATION_HINT =
	'Run the latest reminders migration to enable Subscription value and Vacation date ranges.';

export function isMissingReminderColumnError(
	error: PostgrestError | Error | null | undefined,
): boolean {
	if (!error) return false;
	const message = 'message' in error ? String(error.message ?? '') : String(error);
	const code = 'code' in error ? String((error as PostgrestError).code ?? '') : '';
	return (
		code === '42703' ||
		code === 'PGRST204' ||
		/subscription_value|vacation_end_date|column .* does not exist/i.test(message)
	);
}

export function reminderCreateErrorMessage(
	error: PostgrestError | Error | null | undefined,
	needsExtendedColumns: boolean,
): string {
	if (isMissingReminderColumnError(error) && needsExtendedColumns) {
		return REMINDER_SCHEMA_MIGRATION_HINT;
	}
	if (error && 'message' in error && error.message) {
		return String(error.message);
	}
	return 'Could not create reminder.';
}

export { REMINDER_BASE_SELECT };
