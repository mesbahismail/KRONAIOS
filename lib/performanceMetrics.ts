/** Dashboard + performance page helpers (7-day window by default). */

export type WorkTrendDirection = 'up' | 'down';

function clamp(value: number, min: number, max: number) {
	return Math.max(min, Math.min(max, value));
}

/** 1–10 score from completion, focus consistency, and rest balance (matches performance page weights). */
export function computeProductivityScore1to10(
	avgDailyWorkHours: number,
	avgDailyRestHours: number,
	completionRate: number,
): number {
	const workConsistency = clamp(avgDailyWorkHours / 6, 0, 1);
	const restBalance = clamp(avgDailyRestHours > 0 ? 1 : 0.6, 0, 1);
	const raw = completionRate * 50 + workConsistency * 35 + restBalance * 15;
	return clamp(Math.round(raw / 10) || 1, 1, 10);
}

export function formatAvgDailyHours(hours: number): string {
	if (hours <= 0) return '0h';
	if (hours < 1) return `${Math.round(hours * 60)}m`;
	const h = Math.floor(hours);
	const m = Math.round((hours - h) * 60);
	if (m === 0) return `${h}h`;
	return `${h}h ${m}m`;
}

export function isTaskDone(task: {
	status?: string | null;
	time_assigned_minutes?: number | null;
	total_time_worked_minutes?: number | null;
}): boolean {
	if (task.status) return task.status === 'done';
	const assigned = Number(task.time_assigned_minutes || 0);
	const worked = Number(task.total_time_worked_minutes || 0);
	return assigned > 0 && worked >= assigned;
}

/** 7-day average daily work (seconds → hours), always over 7 calendar days. */
export function computeAvgDailyWorkHours(
	last7Days: Array<{ work: number }>,
): number {
	const days = Array.isArray(last7Days) ? last7Days : [];
	const totalWorkSec = days.reduce((s, d) => s + (d.work || 0), 0);
	return totalWorkSec / 7 / 3600;
}

/** Compare today's work time to yesterday; `last7Days[0]` is today. */
export function computeWorkTrendVsPreviousDay(
	last7Days: Array<{ work: number }>,
): WorkTrendDirection | null {
	if (!Array.isArray(last7Days) || last7Days.length < 2) return null;
	const today = last7Days[0]?.work ?? 0;
	const yesterday = last7Days[1]?.work ?? 0;
	if (today === yesterday) return null;
	return today > yesterday ? 'up' : 'down';
}
