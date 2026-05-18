export type RoutineItem = {
	time: string;
	activity: string;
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

export function getRoutineTimeState(routine: RoutineItem[], now: Date) {
	const safeRoutine = routine.length > 0 ? routine : DEFAULT_ROUTINE;
	const routineStart = timeToMinutes(safeRoutine[0].time);
	const routineEnd = timeToMinutes(safeRoutine[safeRoutine.length - 1].time);
	const nowMinutes = now.getHours() * 60 + now.getMinutes();
	const isSleepMode = nowMinutes < routineStart || nowMinutes >= routineEnd;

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
		if (nowMinutes < routineStart) lineTopPercent = 0;
		if (nowMinutes >= routineEnd) lineTopPercent = 100;
	}

	const currentTimeStr = now.toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit',
	});

	return { safeRoutine, isSleepMode, lineTopPercent, currentTimeStr };
}
