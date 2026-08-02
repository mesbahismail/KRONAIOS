export type AiViewKind =
	| 'project'
	| 'task'
	| 'note'
	| 'routine'
	| 'reminder'
	| 'challenge';

export type AiChatViewLink = {
	kind: AiViewKind;
	/** Button label, e.g. "View project" */
	label: string;
	/** App path including query string */
	href: string;
	/** Optional ids for sessionStorage deep links */
	projectId?: string;
	taskId?: string;
	noteId?: string;
};

export function viewProject(projectId: string, name?: string): AiChatViewLink {
	return {
		kind: 'project',
		label: name ? `View ${name}` : 'View project',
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
			href: `/projects?project=${encodeURIComponent(projectId)}&task=${encodeURIComponent(taskId)}`,
			projectId,
			taskId,
		};
	}
	return {
		kind: 'task',
		label: name ? `View ${name}` : 'View task',
		href: '/projects',
		taskId,
	};
}

export function viewNote(noteId: string, title?: string): AiChatViewLink {
	return {
		kind: 'note',
		label: title ? `View ${title}` : 'View note',
		href: `/notes?id=${encodeURIComponent(noteId)}`,
		noteId,
	};
}

export function viewRoutine(): AiChatViewLink {
	return {
		kind: 'routine',
		label: 'View routine',
		href: '/routine',
	};
}

export function viewReminder(reminderId?: string, name?: string): AiChatViewLink {
	return {
		kind: 'reminder',
		label: name ? `View ${name}` : 'View reminder',
		href: reminderId
			? `/reminders?id=${encodeURIComponent(reminderId)}`
			: '/reminders',
	};
}

export function viewChallenge(): AiChatViewLink {
	return {
		kind: 'challenge',
		label: 'View challenges',
		href: '/challenges',
	};
}
