export type RoutineItem = {
	time: string;
	activity: string;
	/** End time HH:mm; from DB or inferred from next activity. */
	endTime?: string;
};

export const DEFAULT_ROUTINE: RoutineItem[] = [
	{ time: '07:00', activity: 'Wake up' },
	{ time: '07:30', activity: 'Shower' },
	{ time: '08:00', activity: 'Breakfast' },
	{ time: '09:00', activity: 'Work/Study' },
	{ time: '10:30', activity: 'Workout' },
	{ time: '12:00', activity: 'Lunch' },
	{ time: '13:00', activity: 'Work/Study' },
	{ time: '16:00', activity: 'Break' },
	{ time: '18:00', activity: 'Walk' },
	{ time: '19:00', activity: 'Dinner' },
	{ time: '20:00', activity: 'Reading' },
	{ time: '22:00', activity: 'Sleep' },
];

const EMOJI_LEADING = /^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF])/;

export function timeToMinutes(t: string): number {
	const [h, m] = t.split(':').map(Number);
	return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
	const mins = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(time24: string): string {
	const [h, m] = time24.split(':').map(Number);
	const period = h >= 12 ? 'PM' : 'AM';
	const h12 = h % 12 || 12;
	return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatRoutineDuration(totalMinutes: number): string {
	const h = Math.floor(totalMinutes / 60);
	const m = totalMinutes % 60;
	if (h > 0 && m > 0) {
		return `${h} hour${h === 1 ? '' : 's'} ${m} minute${m === 1 ? '' : 's'}`;
	}
	if (h > 0) return `${h} hour${h === 1 ? '' : 's'}`;
	return `${m} minute${m === 1 ? '' : 's'}`;
}

export function routineSegmentDurationMinutes(
	item: RoutineItem,
	nextItem?: RoutineItem,
): number {
	const start = timeToMinutes(item.time);
	let end: number;
	if (item.endTime) {
		end = timeToMinutes(item.endTime);
	} else if (nextItem) {
		end = timeToMinutes(nextItem.time);
	} else {
		end = start + 60;
	}
	let mins = end - start;
	if (mins <= 0) mins += 24 * 60;
	return mins;
}

export function midpointTime(timeA: string, timeB: string): string {
	return minutesToTime(Math.floor((timeToMinutes(timeA) + timeToMinutes(timeB)) / 2));
}

export function routineActivityEmoji(activity: string): string {
	const match = activity.match(EMOJI_LEADING);
	return match ? match[0] : activity[0] ?? '•';
}

export function routineActivityLabel(activity: string): string {
	const match = activity.match(
		/^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF])\s*/,
	);
	return match ? activity.slice(match[0].length) : activity;
}

type RoutineSegment = { start: number; end: number };

function buildRoutineSegments(items: RoutineItem[]): RoutineSegment[] {
	return items.map((item, index) => {
		const start = timeToMinutes(item.time);
		let end: number;
		if (item.endTime) {
			end = timeToMinutes(item.endTime);
		} else if (index < items.length - 1) {
			end = timeToMinutes(items[index + 1].time);
		} else {
			end = timeToMinutes(items[0].time);
		}
		return { start, end };
	});
}

function isMinuteInSegment(nowMinutes: number, start: number, end: number): boolean {
	if (end > start) {
		return nowMinutes >= start && nowMinutes < end;
	}
	return nowMinutes >= start || nowMinutes < end;
}

function isWithinRoutineWindow(nowMinutes: number, segments: RoutineSegment[]): boolean {
	return segments.some((seg) => isMinuteInSegment(nowMinutes, seg.start, seg.end));
}

export function getRoutineTimeState(routine: RoutineItem[], now: Date) {
	const safeRoutine = routine.length > 0 ? routine : DEFAULT_ROUTINE;
	const segments = buildRoutineSegments(safeRoutine);
	const nowMinutes = now.getHours() * 60 + now.getMinutes();
	const isSleepMode = !isWithinRoutineWindow(nowMinutes, segments);

	let lineTopPercent = 0;
	if (!isSleepMode && safeRoutine.length > 1) {
		for (let i = 0; i < safeRoutine.length - 1; i++) {
			const t1 = timeToMinutes(safeRoutine[i].time);
			const t2 = timeToMinutes(safeRoutine[i + 1].time);
			if (nowMinutes >= t1 && nowMinutes < t2) {
				const segPercent = (nowMinutes - t1) / (t2 - t1);
				lineTopPercent = ((i + segPercent) / (safeRoutine.length - 1)) * 100;
				break;
			}
		}
		const routineStart = timeToMinutes(safeRoutine[0].time);
		const last = segments[segments.length - 1];
		const routineEnd = last.end > last.start ? last.end : last.end + 24 * 60;
		if (nowMinutes < routineStart) lineTopPercent = 0;
		if (nowMinutes >= routineEnd % (24 * 60)) lineTopPercent = 100;
	}

	const currentTimeStr = now.toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit',
	});

	return { safeRoutine, isSleepMode, lineTopPercent, currentTimeStr };
}
