export type NoteRow = {
	id: string;
	title: string;
	body: string;
	created_at: string;
	updated_at: string;
};

export function notePreview(body: string, maxLen = 120): string {
	const plain = body.replace(/\s+/g, ' ').trim();
	if (!plain) return 'No content yet';
	return plain.length > maxLen ? `${plain.slice(0, maxLen)}…` : plain;
}

/** Default title from the first words of note prose (ignores checklist lines). */
export function deriveNoteTitleFromBody(body: string, maxWords = 8): string {
	const prose = getProseBody(body).trim();
	if (!prose) return '';

	const oneLine = prose.replace(/\s+/g, ' ').trim();
	const words = oneLine.split(' ').filter(Boolean).slice(0, maxWords);
	if (words.length === 0) return '';

	const derived = words.join(' ');
	return derived.length > 80 ? `${derived.slice(0, 80)}…` : derived;
}

export function noteTitle(title: string, body: string): string {
	const t = title.trim();
	if (t) return t;
	return deriveNoteTitleFromBody(body) || 'Untitled';
}

export type NoteGroup = {
	label: string;
	notes: NoteRow[];
};

/** Sidebar section labels (Apple Notes–style). */
export function groupNotesByDate(
	notes: NoteRow[],
	now = new Date(),
): NoteGroup[] {
	const today = new Date(now);
	today.setHours(0, 0, 0, 0);

	const buckets = new Map<string, NoteRow[]>();
	const order: string[] = [];

	const labelFor = (updatedAt: string) => {
		const d = new Date(updatedAt);
		const day = new Date(d);
		day.setHours(0, 0, 0, 0);
		const daysAgo = Math.floor((today.getTime() - day.getTime()) / 86400000);

		if (daysAgo <= 7) return 'Previous 7 Days';
		if (daysAgo <= 30) return 'Previous 30 Days';

		const sameYear = d.getFullYear() === today.getFullYear();
		if (sameYear) {
			return d.toLocaleDateString(undefined, { month: 'long' });
		}
		return String(d.getFullYear());
	};

	for (const note of notes) {
		const label = labelFor(note.updated_at);
		if (!buckets.has(label)) {
			buckets.set(label, []);
			order.push(label);
		}
		buckets.get(label)!.push(note);
	}

	return order.map((label) => ({ label, notes: buckets.get(label)! }));
}

export function formatNoteListMeta(updatedAt: string): string {
	const d = new Date(updatedAt);
	const now = new Date();
	const sameDay =
		d.getDate() === now.getDate() &&
		d.getMonth() === now.getMonth() &&
		d.getFullYear() === now.getFullYear();

	if (sameDay) {
		return d.toLocaleTimeString(undefined, {
			hour: 'numeric',
			minute: '2-digit',
		});
	}
	return d.toLocaleDateString(undefined, {
		day: 'numeric',
		month: 'short',
		year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
	});
}

export function formatNoteEditorTimestamp(updatedAt: string): string {
	return new Date(updatedAt).toLocaleString(undefined, {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
	});
}

const CHECKLIST_STRICT_RE = /^- \[([ xX])\] (.*)$/;
const CHECKLIST_LOOSE_RE = /^- \[([ xX]?)\]\s*(.*)$/;
export const PROJECT_TASKS_HEADER_PREFIX = '### Tasks · ';
export const PROJECT_TASKS_NOTE_ONLY_SUFFIX = 'note-only';
export const PROJECT_TASKS_FOLDER_SUFFIX = 'folder';
const PROJECT_TASKS_UUID_SUFFIX_RE =
	/^(.+?) · ([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export type ChecklistLine = {
	/** Stable index within the checklist (not raw body line number). */
	id: number;
	checked: boolean;
	text: string;
};

export type ChecklistGroup = {
	projectName: string | null;
	projectId: string | null;
	/** Note-only cards are not linked or synced to the Projects page. */
	noteOnly: boolean;
	/** Local tasks folder in the note (not a project). */
	isTaskFolder: boolean;
	items: ChecklistLine[];
};

export function isProjectTasksHeader(line: string): boolean {
	return line.trim().startsWith(PROJECT_TASKS_HEADER_PREFIX);
}

export function parseProjectTasksHeader(line: string): {
	projectName: string | null;
	projectId: string | null;
	noteOnly: boolean;
	isTaskFolder: boolean;
} {
	const trimmed = line.trim();
	if (!trimmed.startsWith(PROJECT_TASKS_HEADER_PREFIX)) {
		return { projectName: null, projectId: null, noteOnly: false, isTaskFolder: false };
	}
	const rest = trimmed.slice(PROJECT_TASKS_HEADER_PREFIX.length);
	const folderSuffix = ` · ${PROJECT_TASKS_FOLDER_SUFFIX}`;
	if (rest.endsWith(folderSuffix)) {
		return {
			projectName: rest.slice(0, -folderSuffix.length).trim(),
			projectId: null,
			noteOnly: true,
			isTaskFolder: true,
		};
	}
	const noteOnlySuffix = ` · ${PROJECT_TASKS_NOTE_ONLY_SUFFIX}`;
	if (rest.endsWith(noteOnlySuffix)) {
		return {
			projectName: rest.slice(0, -noteOnlySuffix.length).trim(),
			projectId: null,
			noteOnly: true,
			isTaskFolder: false,
		};
	}
	const idMatch = rest.match(PROJECT_TASKS_UUID_SUFFIX_RE);
	if (idMatch) {
		return {
			projectName: idMatch[1].trim(),
			projectId: idMatch[2],
			noteOnly: false,
			isTaskFolder: false,
		};
	}
	return { projectName: rest.trim(), projectId: null, noteOnly: false, isTaskFolder: false };
}

export function projectNameFromHeader(line: string): string | null {
	return parseProjectTasksHeader(line).projectName;
}

export function formatProjectTasksHeader(
	projectName: string,
	options?: {
		projectId?: string | null;
		noteOnly?: boolean;
		isTaskFolder?: boolean;
	},
): string {
	const name = projectName.trim();
	if (options?.projectId) {
		return `${PROJECT_TASKS_HEADER_PREFIX}${name} · ${options.projectId}`;
	}
	if (options?.isTaskFolder) {
		return `${PROJECT_TASKS_HEADER_PREFIX}${name} · ${PROJECT_TASKS_FOLDER_SUFFIX}`;
	}
	if (options?.noteOnly) {
		return `${PROJECT_TASKS_HEADER_PREFIX}${name} · ${PROJECT_TASKS_NOTE_ONLY_SUFFIX}`;
	}
	return `${PROJECT_TASKS_HEADER_PREFIX}${name}`;
}

export function isChecklistLine(line: string): boolean {
	return CHECKLIST_LOOSE_RE.test(line.trim());
}

function formatChecklistLine(checked: boolean, text: string) {
	return `- [${checked ? 'x' : ' '}] ${text}`;
}

/** Fix malformed lines like `- []` so the checklist parser can read them. */
export function normalizeNoteBody(body: string): string {
	return body
		.split('\n')
		.map((line) => {
			const match = line.match(CHECKLIST_LOOSE_RE);
			if (!match) return line;
			return formatChecklistLine(
				match[1].toLowerCase() === 'x',
				match[2] ?? '',
			);
		})
		.join('\n');
}

export function parseChecklistGroups(body: string): ChecklistGroup[] {
	const lines = normalizeNoteBody(body).split('\n');
	const groups: ChecklistGroup[] = [];
	let current: ChecklistGroup = {
		projectName: null,
		projectId: null,
		noteOnly: false,
		isTaskFolder: false,
		items: [],
	};
	let itemId = 0;

	const flush = () => {
		if (current.items.length > 0 || current.projectName !== null) {
			groups.push(current);
			current = {
				projectName: null,
				projectId: null,
				noteOnly: false,
				isTaskFolder: false,
				items: [],
			};
		}
	};

	for (const line of lines) {
		if (isProjectTasksHeader(line)) {
			flush();
			const parsed = parseProjectTasksHeader(line);
			current = {
				projectName: parsed.projectName,
				projectId: parsed.projectId,
				noteOnly: parsed.noteOnly,
				isTaskFolder: parsed.isTaskFolder,
				items: [],
			};
			continue;
		}
		const match = line.match(CHECKLIST_STRICT_RE);
		if (!match) continue;
		current.items.push({
			id: itemId++,
			checked: match[1].toLowerCase() === 'x',
			text: match[2],
		});
	}
	flush();
	return groups;
}

export function parseChecklistLines(body: string): ChecklistLine[] {
	return parseChecklistGroups(body).flatMap((group) => group.items);
}

function nextChecklistItemId(body: string): number {
	const items = parseChecklistLines(body);
	return items.reduce((max, item) => Math.max(max, item.id), -1) + 1;
}

/** Note prose only — checklist and project header lines are edited in the task panel. */
export function getProseBody(body: string): string {
	const lines = normalizeNoteBody(body).split('\n');
	const prose: string[] = [];
	let hasChecklistBelow = false;
	for (const line of lines) {
		if (isChecklistLine(line) || isProjectTasksHeader(line)) {
			hasChecklistBelow = true;
			break;
		}
		prose.push(line);
	}
	// Drop the blank line inserted between prose and checklist sections.
	if (hasChecklistBelow && prose.length >= 3 && prose[prose.length - 1] === '') {
		prose.pop();
	}
	return prose.join('\n').replace(/\n{3,}/g, '\n\n');
}

function checklistLinesFromItems(
	items: Pick<ChecklistLine, 'checked' | 'text'>[],
): string[] {
	return items.map((item) => formatChecklistLine(item.checked, item.text));
}

export function composeNoteBodyFromGroups(
	prose: string,
	groups: ChecklistGroup[],
): string {
	const checklistParts: string[] = [];
	for (const group of groups) {
		if (group.projectName !== null) {
			checklistParts.push(
				formatProjectTasksHeader(group.projectName, {
					projectId: group.projectId,
					noteOnly: group.noteOnly,
					isTaskFolder: group.isTaskFolder,
				}),
			);
		}
		checklistParts.push(...checklistLinesFromItems(group.items));
	}
	const checklistBlock = checklistParts.join('\n').trimEnd();
	if (!checklistBlock) return prose;

	const proseForJoin = prose.trimEnd();
	if (!proseForJoin) return `${checklistBlock}\n`;
	return `${proseForJoin}\n\n${checklistBlock}\n`;
}

/** Rebuild stored note body from prose + checklist items. */
export function composeNoteBody(
	prose: string,
	items: Pick<ChecklistLine, 'checked' | 'text'>[],
): string {
	if (items.length === 0) return prose;
	const withIds = items.map((item, id) => ({ ...item, id }));
	return composeNoteBodyFromGroups(prose, [
		{
			projectName: null,
			projectId: null,
			noteOnly: false,
			isTaskFolder: false,
			items: withIds as ChecklistLine[],
		},
	]);
}

/** Merge prose edits with checklist lines already in `body`. */
export function mergeProseIntoBody(prose: string, body: string): string {
	return composeNoteBodyFromGroups(prose, parseChecklistGroups(body));
}

function upsertProjectTaskGroup(
	body: string,
	projectName: string,
	taskNames: string[],
	projectId: string | null = null,
): string {
	const name = projectName.trim();
	if (!name) return body;

	const prose = getProseBody(body);
	const groups = parseChecklistGroups(body);
	let group = groups.find(
		(entry) =>
			(projectId && entry.projectId === projectId) || entry.projectName === name,
	);
	if (!group) {
		group = {
			projectName: name,
			projectId,
			noteOnly: false,
			isTaskFolder: false,
			items: [],
		};
		groups.push(group);
	} else if (projectId && !group.projectId && !group.noteOnly) {
		group.projectId = projectId;
	}

	let nextId = nextChecklistItemId(body);
	for (const text of taskNames) {
		group.items.push({ id: nextId++, checked: false, text });
	}

	return composeNoteBodyFromGroups(prose, groups);
}

export function insertProjectTasksIntoNote(
	body: string,
	projectName: string,
	taskNames: string[],
	projectId: string | null = null,
): string {
	const trimmedTasks = taskNames.map((task) => task.trim()).filter(Boolean);
	if (trimmedTasks.length === 0) return body;
	return upsertProjectTaskGroup(body, projectName, trimmedTasks, projectId);
}

/** Insert an empty project task card (user can add tasks inside the card). */
export function insertProjectTaskGroup(
	body: string,
	projectName: string,
	projectId: string | null = null,
	noteOnly = false,
): string {
	const name = projectName.trim();
	if (!name) return body;
	const prose = getProseBody(body);
	const groups = parseChecklistGroups(body);
	if (
		groups.some(
			(group) =>
				(projectId && group.projectId === projectId) ||
				group.projectName === name,
		)
	) {
		return body;
	}
	groups.push({
		projectName: name,
		projectId: noteOnly ? null : projectId,
		noteOnly,
		isTaskFolder: false,
		items: [],
	});
	return composeNoteBodyFromGroups(prose, groups);
}

/** Insert a note-only tasks folder (not linked to Projects). */
export function insertTaskFolder(body: string, folderName: string): string {
	const name = folderName.trim();
	if (!name) return body;
	const prose = getProseBody(body);
	const groups = parseChecklistGroups(body);
	if (groups.some((group) => group.projectName === name)) {
		return body;
	}
	groups.push({
		projectName: name,
		projectId: null,
		noteOnly: true,
		isTaskFolder: true,
		items: [],
	});
	return composeNoteBodyFromGroups(prose, groups);
}

function mapChecklistGroups(
	body: string,
	mapper: (groups: ChecklistGroup[]) => ChecklistGroup[],
): string {
	return composeNoteBodyFromGroups(getProseBody(body), mapper(parseChecklistGroups(body)));
}

export function attachProjectIdsToGroups(
	body: string,
	links: Record<string, string>,
): string {
	if (Object.keys(links).length === 0) return body;
	return mapChecklistGroups(body, (groups) =>
		groups.map((group) => {
			if (group.projectId || group.noteOnly || !group.projectName) return group;
			const linkedId = links[group.projectName];
			return linkedId ? { ...group, projectId: linkedId } : group;
		}),
	);
}

export function toggleChecklistLine(body: string, itemId: number): string {
	if (!parseChecklistLines(body).some((item) => item.id === itemId)) return body;
	return mapChecklistGroups(body, (groups) =>
		groups.map((group) => ({
			...group,
			items: group.items.map((item) =>
				item.id === itemId ? { ...item, checked: !item.checked } : item,
			),
		})),
	);
}

export function setChecklistItemText(
	body: string,
	itemId: number,
	text: string,
): string {
	if (!parseChecklistLines(body).some((item) => item.id === itemId)) return body;
	return mapChecklistGroups(body, (groups) =>
		groups.map((group) => ({
			...group,
			items: group.items.map((item) =>
				item.id === itemId ? { ...item, text } : item,
			),
		})),
	);
}

export function removeChecklistLine(body: string, itemId: number): string {
	return mapChecklistGroups(body, (groups) =>
		groups
			.map((group) => ({
				...group,
				items: group.items.filter((item) => item.id !== itemId),
			}))
			.filter((group) => group.projectName !== null || group.items.length > 0),
	);
}

export function renameProjectTaskGroupAt(
	body: string,
	groupIndex: number,
	newName: string,
): string {
	return mapChecklistGroups(body, (groups) => {
		if (groupIndex < 0 || groupIndex >= groups.length) return groups;
		if (groups[groupIndex].projectName === null) return groups;
		return groups.map((group, index) =>
			index === groupIndex ? { ...group, projectName: newName } : group,
		);
	});
}

export function removeProjectTaskGroupAt(body: string, groupIndex: number): string {
	return mapChecklistGroups(body, (groups) => {
		if (groupIndex < 0 || groupIndex >= groups.length) return groups;
		return groups.filter((_, index) => index !== groupIndex);
	});
}

export function addChecklistItemAtGroup(
	body: string,
	groupIndex: number,
	text = '',
): string {
	const prose = getProseBody(body);
	const groups = parseChecklistGroups(body);
	if (groupIndex < 0 || groupIndex >= groups.length) return body;
	const nextId = nextChecklistItemId(body);
	const group = groups[groupIndex];
	groups[groupIndex] = {
		...group,
		items: [...group.items, { id: nextId, checked: false, text }],
	};
	return composeNoteBodyFromGroups(prose, groups);
}

export function addChecklistItem(
	body: string,
	text = '',
	projectName: string | null = null,
): string {
	const prose = getProseBody(body);
	const groups = parseChecklistGroups(body);
	const nextId = nextChecklistItemId(body);
	let groupIndex = groups.findIndex((group) => group.projectName === projectName);
	if (groupIndex < 0) {
		groups.push({
			projectName,
			projectId: null,
			noteOnly: false,
			isTaskFolder: false,
			items: [],
		});
		groupIndex = groups.length - 1;
	}
	groups[groupIndex].items.push({ id: nextId, checked: false, text });
	return composeNoteBodyFromGroups(prose, groups);
}

export function insertChecklistAtCursor(
	body: string,
	cursorLine: number,
): string {
	const lines = body.split('\n');
	const insert = formatChecklistLine(false, '');
	if (cursorLine < 0 || cursorLine >= lines.length) {
		return addChecklistItem(body);
	}
	lines.splice(cursorLine, 0, insert);
	return lines.join('\n');
}

/** Sidebar preview from prose only (skips checklist lines). */
export function noteListPreview(body: string, maxLen = 72): string {
	return notePreview(getProseBody(body), maxLen);
}
