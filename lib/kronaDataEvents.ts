/** Cross-page data sync events (dashboard widgets, performance, projects). */

export function notifyTasksUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:tasks-updated'));
}

/** Recompute daily challenge progress immediately (after task status changes). */
export function notifyChallengesSyncNow() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:challenges-sync-now'));
}

export function notifyRemindersUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:reminders-updated'));
}

export function notifyNotesUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:notes-updated'));
}

export function notifySessionsUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:sessions-updated'));
}

export function notifyChallengesUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:challenges-updated'));
}

export function notifyRoutinesUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:routines-updated'));
}

export function notifyVacationModeUpdated() {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new Event('krona:vacation-updated'));
}
