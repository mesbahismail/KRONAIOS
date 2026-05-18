export type DashboardReminderRow = {
	id: string;
	name: string;
	type: string;
	due_date: string | null;
	date_created: string;
};

export function reminderDueIso(row: {
	due_date: string | null;
	date_created: string;
}): string {
	return row.due_date ?? row.date_created;
}

export function daysUntilLabel(dateIso: string): string {
	const now = new Date();
	const due = new Date(dateIso);
	const diff = due.getTime() - now.getTime();
	if (diff < 0) return 'Overdue';
	const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
	if (days === 0) return 'Today';
	if (days === 1) return '1 day left';
	return `${days} days left`;
}

export function formatReminderDue(dateIso: string): string {
	return new Date(dateIso).toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
	});
}
