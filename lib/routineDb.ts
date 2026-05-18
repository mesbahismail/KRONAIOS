import { timeToMinutes, type RoutineItem } from '@/lib/routine';

const HHMM_RE = /^(\d{1,2}):(\d{2})$/;

function explicitEndTimeToSql(endHHmm: string): string | null {
	const m = endHHmm.trim().match(HHMM_RE);
	if (!m) return null;
	const h = Number(m[1]);
	const min = Number(m[2]);
	if (!Number.isInteger(h) || !Number.isInteger(min) || h < 0 || h > 23 || min < 0 || min > 59) {
		return null;
	}
	return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`;
}

/** Resolved `activity_end_time` for DB and display (HH:mm:ss). */
export function resolveActivityEndSql(item: RoutineItem, nextItem?: RoutineItem): string {
	if (item.endTime) {
		const fromExplicit = explicitEndTimeToSql(item.endTime);
		if (fromExplicit) {
			// Ignore zero-length ends (legacy rows from the old hour-23 cap).
			if (timeToMinutes(item.endTime) !== timeToMinutes(item.time)) {
				return fromExplicit;
			}
		}
	}
	return toActivityEndSql(item.time, nextItem?.time);
}

const DEFAULT_ACTIVITY_DURATION_MINUTES = 60;
const MINUTES_PER_DAY = 24 * 60;

export function toActivityEndSql(startTime: string, nextStartTime?: string): string {
	if (nextStartTime) return `${nextStartTime}:00`;
	const endMinutes =
		(timeToMinutes(startTime) + DEFAULT_ACTIVITY_DURATION_MINUTES) % MINUTES_PER_DAY;
	const h = Math.floor(endMinutes / 60);
	const m = endMinutes % 60;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

export function mapDbRowsToRoutineItems(
	rows: Array<{
		activity_name: string;
		activity_start_time: string;
		activity_end_time: string | null;
	}>,
): RoutineItem[] {
	return rows.map((row) => {
		const time = row.activity_start_time.slice(0, 5);
		const endRaw = row.activity_end_time?.slice(0, 5);
		const endTime =
			endRaw && timeToMinutes(endRaw) !== timeToMinutes(time) ? endRaw : undefined;
		return {
			time,
			endTime,
			activity: row.activity_name,
		};
	});
}

export function routineItemsToInsertRows(
	items: RoutineItem[],
	userId: string,
	dayOfWeek: number,
): Array<{
	user_id: string;
	version: number;
	activity_name: string;
	activity_start_time: string;
	activity_end_time: string;
	day_of_week: number;
}> {
	return items.map((item, idx) => ({
		user_id: userId,
		version: 1,
		activity_name: item.activity,
		activity_start_time: `${item.time}:00`,
		activity_end_time: resolveActivityEndSql(item, items[idx + 1]),
		day_of_week: dayOfWeek,
	}));
}
