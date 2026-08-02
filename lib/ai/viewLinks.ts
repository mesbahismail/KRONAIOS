export type AiViewKind =
	| 'project'
	| 'task'
	| 'note'
	| 'routine'
	| 'reminder'
	| 'challenge'
	| 'page';

export type AiChatViewLink = {
	kind: AiViewKind;
	/** Button label, e.g. "View project" */
	label: string;
	/** App path including query string */
	href: string;
	/** Short human title for compact entity rows, e.g. the entity's name. */
	title?: string;
	/** Secondary line for entity rows, e.g. a deadline or the entity kind. */
	subtitle?: string;
	/** Optional ids for sessionStorage deep links */
	projectId?: string;
	taskId?: string;
	noteId?: string;
	reminderId?: string;
	challengeId?: string;
};

export function viewProject(
	projectId: string,
	name?: string,
): AiChatViewLink {
	return {
		kind: 'project',
		label: name ? `View ${name}` : 'View project',
		title: name || 'Project',
		subtitle: 'Project',
		href: `/projects?project=${encodeURIComponent(projectId)}`,
		projectId,
	};
}

export function viewTask(
	taskId: string,
	projectId?: string | null,
	name?: string,
): AiChatViewLink {
	if (projectId) {
		return {
			kind: 'task',
			label: name ? `View ${name}` : 'View task',
			title: name || 'Task',
			subtitle: 'Task',
			href: `/projects?project=${encodeURIComponent(projectId)}&task=${encodeURIComponent(taskId)}`,
			projectId,
			taskId,
		};
	}
	return {
		kind: 'task',
		label: name ? `View ${name}` : 'View task',
		title: name || 'Task',
		subtitle: 'Task',
		href: '/projects',
		taskId,
	};
}

export function viewNote(noteId: string, title?: string): AiChatViewLink {
	return {
		kind: 'note',
		label: title ? `View ${title}` : 'View note',
		title: title || 'Note',
		subtitle: 'Note',
		href: `/notes?id=${encodeURIComponent(noteId)}`,
		noteId,
	};
}

export function viewRoutine(): AiChatViewLink {
	return {
		kind: 'routine',
		label: 'View routine',
		title: 'Routine',
		subtitle: 'Routine',
		href: '/routine',
	};
}

export function viewReminder(
	reminderId?: string,
	name?: string,
): AiChatViewLink {
	return {
		kind: 'reminder',
		label: name ? `View ${name}` : 'View reminder',
		title: name || 'Reminder',
		subtitle: 'Reminder',
		href: reminderId
			? `/reminders?id=${encodeURIComponent(reminderId)}`
			: '/reminders',
		reminderId,
	};
}

export function viewChallenge(
	challengeId?: string,
	name?: string,
): AiChatViewLink {
	return {
		kind: 'challenge',
		label: name ? `View ${name}` : 'View challenges',
		title: name || 'Challenges',
		subtitle: 'Challenge',
		href: challengeId
			? `/challenges?id=${encodeURIComponent(challengeId)}`
			: '/challenges',
		challengeId,
	};
}

/** Pages the AI can send the user to via the `navigate_app` tool. */
const AI_NAV_PAGES = {
	home: { href: '/', label: 'Home' },
	projects: { href: '/projects', label: 'Projects' },
	notes: { href: '/notes', label: 'Notes' },
	routine: { href: '/routine', label: 'Routine' },
	reminders: { href: '/reminders', label: 'Reminders' },
	challenges: { href: '/challenges', label: 'Challenges' },
	settings: { href: '/settings', label: 'Settings' },
	performance: { href: '/performance', label: 'Performance' },
	help: { href: '/help', label: 'Help' },
	timer: { href: '/timer', label: 'Timer' },
} as const;

export type AiNavPage = keyof typeof AI_NAV_PAGES;

export const AI_NAV_PAGE_NAMES = Object.keys(AI_NAV_PAGES) as AiNavPage[];

/** Normalizes a free-form page name into a known nav page, or null. */
export function resolveAiNavPage(page: string): AiNavPage | null {
	const key = page.trim().toLowerCase();
	return (AI_NAV_PAGE_NAMES as string[]).includes(key)
		? (key as AiNavPage)
		: null;
}

export function viewPage(page: AiNavPage): AiChatViewLink {
	const entry = AI_NAV_PAGES[page];
	return {
		kind: 'page',
		label: `Go to ${entry.label}`,
		title: entry.label,
		subtitle: 'Page',
		href: entry.href,
	};
}
