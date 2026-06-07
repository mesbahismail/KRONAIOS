'use client';

export type PomodoroPreferences = {
	allowSound: boolean;
	notifyTimer: boolean;
	/** When true, the next work/rest period starts automatically when one ends. */
	autoAdvance: boolean;
};

export const POMODORO_PREFS_KEY = 'krona:pomodoro-preferences';
export const POMODORO_PREFS_CHANGED_EVENT = 'krona:pomodoro-preferences-changed';

const DEFAULT_PREFERENCES: PomodoroPreferences = {
	allowSound: true,
	notifyTimer: true,
	autoAdvance: true,
};

function normalizePreferences(
	raw: Partial<PomodoroPreferences> | null | undefined,
): PomodoroPreferences {
	return {
		allowSound: raw?.allowSound !== false,
		notifyTimer: raw?.notifyTimer !== false,
		autoAdvance: raw?.autoAdvance !== false,
	};
}

export function readPomodoroPreferences(): PomodoroPreferences {
	if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
	try {
		const raw = window.localStorage.getItem(POMODORO_PREFS_KEY);
		if (!raw) return DEFAULT_PREFERENCES;
		return normalizePreferences(JSON.parse(raw) as Partial<PomodoroPreferences>);
	} catch {
		return DEFAULT_PREFERENCES;
	}
}

export function persistPomodoroPreferences(
	patch: Partial<PomodoroPreferences>,
): PomodoroPreferences {
	const next = normalizePreferences({
		...readPomodoroPreferences(),
		...patch,
	});
	try {
		window.localStorage.setItem(POMODORO_PREFS_KEY, JSON.stringify(next));
		window.dispatchEvent(new Event(POMODORO_PREFS_CHANGED_EVENT));
	} catch {
		/* ignore */
	}
	return next;
}
