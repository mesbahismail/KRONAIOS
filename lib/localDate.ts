/** Local calendar date as YYYY-MM-DD (avoids UTC drift from toISOString). */
export function localDateKey(date: Date = new Date()): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

export function isSameLocalDay(timestamp: number, dayKey: string): boolean {
	return localDateKey(new Date(timestamp)) === dayKey;
}

export function localDayStart(dateKey: string): Date {
	const [y, m, d] = dateKey.split('-').map(Number);
	return new Date(y, m - 1, d, 0, 0, 0, 0);
}
