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
