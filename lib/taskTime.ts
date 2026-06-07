/**
 * Convert tracked seconds to whole minutes for `tasks.total_time_worked_minutes`.
 * Values under 30s round to 0 with Math.round — we store at least 1 minute when
 * any work was recorded so dashboard persistence matches Pomodoro flushes.
 */
export function secondsToWorkedMinutes(seconds: number): number {
	if (!Number.isFinite(seconds) || seconds <= 0) return 0;
	const rounded = Math.round(seconds / 60);
	return rounded > 0 ? rounded : 1;
}

/** Round fractional hours for display (e.g. 0.433… → "0.4", 5 → "5"). */
export function formatDecimalHours(hours: number, decimals = 1): string {
	const n = Number(hours);
	if (!Number.isFinite(n)) return '0';
	const factor = 10 ** decimals;
	return String(Math.round(n * factor) / factor);
}

/** Numeric hours rounded from minutes (avoids 26/60 float noise in state). */
export function hoursFromMinutes(minutes: number, decimals = 1): number {
	const m = Number(minutes);
	if (!Number.isFinite(m) || m <= 0) return 0;
	return Number(formatDecimalHours(m / 60, decimals));
}

/** Hours with "h" suffix for compact labels (e.g. "0.4h"). */
export function formatDecimalHoursLabel(hours: number, decimals = 1): string {
	return `${formatDecimalHours(hours, decimals)}h`;
}

export function minutesToDisplayHours(minutes: number, decimals = 1): string {
	return formatDecimalHours(minutes / 60, decimals);
}

export function minutesToDisplayHoursLabel(minutes: number, decimals = 1): string {
	return formatDecimalHoursLabel(minutes / 60, decimals);
}

export function secondsToDisplayHours(seconds: number, decimals = 1): string {
	return formatDecimalHours(seconds / 3600, decimals);
}
