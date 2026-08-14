import type { AiChatViewLink } from '@/lib/ai/viewLinks';

export type AiHintKind =
	| 'deadline'
	| 'overdue'
	| 'routine'
	| 'reminder'
	| 'focus'
	| 'wellness'
	| 'productivity'
	| 'challenge';

export type AiHint = {
	id: string;
	kind: AiHintKind;
	title: string;
	body: string;
	cta?: string;
	view?: AiChatViewLink;
};

export type AiHintsWorkspaceSnapshot = {
	pendingTasks: Array<{
		id: string;
		name: string;
		deadline: string | null;
		project_id: string | null;
	}>;
	reminders: Array<{
		id: string;
		name: string;
		type: string | null;
		due_date: string | null;
	}>;
	routineToday: Array<{
		activity_name: string;
		activity_start_time: string;
		activity_end_time: string | null;
	}>;
	challengesToday: Array<{
		id: string;
		title: string;
		status: string | null;
		challenge_type: string | null;
		target_value: number | null;
		progress_value: number | null;
	}>;
	focusMinutesToday: number;
	projectCount: number;
	preferences?: string;
	nowIso: string;
	localDate: string;
};

function shortName(name: string, max = 28): string {
	const trimmed = name.trim();
	if (trimmed.length <= max) return trimmed;
	return `${trimmed.slice(0, max - 1)}…`;
}

function hoursUntil(isoOrDate: string, now: Date): number | null {
	const due = new Date(isoOrDate);
	if (Number.isNaN(due.getTime())) return null;
	return (due.getTime() - now.getTime()) / (1000 * 60 * 60);
}

function taskView(task: {
	id: string;
	project_id: string | null;
}): AiChatViewLink {
	return {
		kind: 'task',
		label: 'View task',
		href: task.project_id
			? `/projects?project=${encodeURIComponent(task.project_id)}&task=${encodeURIComponent(task.id)}`
			: '/projects',
		projectId: task.project_id ?? undefined,
		taskId: task.id,
	};
}

/** Build short, Krona-data daily tips from the live workspace. */
export function buildAiHintsFromSnapshot(
	snapshot: AiHintsWorkspaceSnapshot,
): AiHint[] {
	const now = new Date(snapshot.nowIso);
	const hints: AiHint[] = [];

	for (const task of snapshot.pendingTasks) {
		if (!task.deadline) continue;
		const hours = hoursUntil(task.deadline, now);
		if (hours == null) continue;
		const name = shortName(task.name);
		if (hours < 0) {
			hints.push({
				id: `overdue:${task.id}`,
				kind: 'overdue',
				title: 'Task overdue',
				body: `Finish “${name}” or move the deadline.`,
				cta: 'View task',
				view: taskView(task),
			});
		} else if (hours <= 24) {
			hints.push({
				id: `deadline:${task.id}:${snapshot.localDate}`,
				kind: 'deadline',
				title: 'Deadline today',
				body:
					hours < 1
						? `“${name}” is due within the hour.`
						: `“${name}” is due in ${Math.ceil(hours)}h.`,
				cta: 'View task',
				view: taskView(task),
			});
		} else if (hours <= 72) {
			hints.push({
				id: `deadline3:${task.id}:${snapshot.localDate}`,
				kind: 'deadline',
				title: 'Upcoming deadline',
				body: `Block time for “${name}” this week.`,
				cta: 'View task',
				view: taskView(task),
			});
		}
	}

	for (const rem of snapshot.reminders) {
		if (!rem.due_date) continue;
		const hours = hoursUntil(rem.due_date, now);
		if (hours == null || hours < -12 || hours > 36) continue;
		const name = shortName(rem.name, 24);
		hints.push({
			id: `reminder:${rem.id}:${snapshot.localDate}`,
			kind: 'reminder',
			title: hours < 0 ? 'Reminder due' : 'Reminder soon',
			body:
				hours < 0
					? `Handle “${name}” in Reminders.`
					: `“${name}” is coming up.`,
			cta: 'View reminder',
			view: { kind: 'reminder', label: 'View reminder', href: '/reminders' },
		});
	}

	for (const challenge of snapshot.challengesToday) {
		if (challenge.status === 'completed' || challenge.status === 'archived') {
			continue;
		}
		const target = challenge.target_value ?? 0;
		const progress = challenge.progress_value ?? 0;
		const title = shortName(challenge.title || 'Daily challenge', 24);
		if (target > 0 && progress < target) {
			const left = Math.max(0, target - progress);
			const isFocus = challenge.challenge_type === 'focus_minutes';
			const isRest = challenge.challenge_type === 'rest_minutes';
			hints.push({
				id: `challenge:${challenge.id}:${snapshot.localDate}`,
				kind: 'challenge',
				title: 'Daily challenge',
				body: isFocus
					? `“${title}” — ${left} focus min left.`
					: isRest
						? `“${title}” — ${left} rest min left.`
						: `“${title}” — ${left} left today.`,
				cta: 'View challenge',
				view: {
					kind: 'challenge',
					label: 'View challenges',
					href: '/challenges',
				},
			});
		}
	}

	if (snapshot.focusMinutesToday > 0 && snapshot.focusMinutesToday < 25) {
		hints.push({
			id: `focus:low:${snapshot.localDate}`,
			kind: 'focus',
			title: 'Light focus so far',
			body: `${Math.round(snapshot.focusMinutesToday)} min tracked — start a timer.`,
			cta: 'Open home',
			view: { kind: 'project', label: 'Home', href: '/' },
		});
	} else if (snapshot.focusMinutesToday >= 90) {
		hints.push({
			id: `focus:strong:${snapshot.localDate}`,
			kind: 'focus',
			title: 'Strong focus day',
			body: `${Math.round(snapshot.focusMinutesToday)} min done — protect a short break.`,
			cta: 'See performance',
			view: { kind: 'project', label: 'Performance', href: '/performance' },
		});
	}

	const openCount = snapshot.pendingTasks.length;
	if (openCount >= 8) {
		hints.push({
			id: `productivity:backlog:${snapshot.localDate}`,
			kind: 'productivity',
			title: 'Busy backlog',
			body: `${openCount} open tasks — pick top 3 in Projects.`,
			cta: 'View projects',
			view: { kind: 'project', label: 'View projects', href: '/projects' },
		});
	} else if (openCount === 0 && snapshot.projectCount > 0) {
		hints.push({
			id: `productivity:empty:${snapshot.localDate}`,
			kind: 'productivity',
			title: 'No open tasks',
			body: 'Add one clear next step in a project.',
			cta: 'View projects',
			view: { kind: 'project', label: 'View projects', href: '/projects' },
		});
	}

	const hour = now.getHours();
	if (hour >= 21 && openCount > 0) {
		const first = snapshot.pendingTasks[0];
		hints.push({
			id: `wellness:winddown:${snapshot.localDate}`,
			kind: 'wellness',
			title: 'Wind down',
			body: first
				? `Park “${shortName(first.name, 22)}” for tomorrow.`
				: 'Close Krona for tonight — plan tomorrow first.',
			cta: first ? 'View task' : 'View projects',
			view: first
				? taskView(first)
				: { kind: 'project', label: 'View projects', href: '/projects' },
		});
	} else if (hour >= 9 && hour <= 11 && openCount > 0) {
		const first = snapshot.pendingTasks[0];
		if (first) {
			hints.push({
				id: `focus:morning:${snapshot.localDate}:${first.id}`,
				kind: 'focus',
				title: 'Morning focus',
				body: `Start with “${shortName(first.name)}”.`,
				cta: 'View task',
				view: taskView(first),
			});
		}
	}

	const prefs = snapshot.preferences?.toLowerCase() ?? '';
	if (prefs.includes('gym') || prefs.includes('workout')) {
		hints.push({
			id: `pref-gym:${snapshot.localDate}`,
			kind: 'wellness',
			title: 'Training priority',
			body: 'Your prefs say protect workout time — schedule it as a task or reminder.',
			cta: 'View projects',
			view: { kind: 'project', label: 'View projects', href: '/projects' },
		});
	}

	const priority: Record<AiHintKind, number> = {
		overdue: 0,
		deadline: 1,
		challenge: 2,
		wellness: 3,
		reminder: 4,
		focus: 5,
		productivity: 6,
		routine: 7,
	};

	return hints.sort((a, b) => priority[a.kind] - priority[b.kind]);
}

export function pickNextAiHint(
	hints: AiHint[],
	seenIds: Set<string>,
): AiHint | null {
	return hints.find((hint) => !seenIds.has(hint.id)) ?? null;
}
