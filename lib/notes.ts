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
export function groupNotesByDate(notes: NoteRow[], now = new Date()): NoteGroup[] {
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
		return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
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

export type ChecklistLine = {
	/** Stable index within the checklist (not raw body line number). */
	id: number;
	checked: boolean;
	text: string;
};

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
			return formatChecklistLine(match[1].toLowerCase() === 'x', match[2] ?? '');
		})
		.join('\n');
}

export function parseChecklistLines(body: string): ChecklistLine[] {
	const lines = normalizeNoteBody(body).split('\n');
	const items: ChecklistLine[] = [];
	let id = 0;
	for (let i = 0; i < lines.length; i++) {
		const match = lines[i].match(CHECKLIST_STRICT_RE);
		if (!match) continue;
		items.push({
			id: id++,
			checked: match[1].toLowerCase() === 'x',
			text: match[2],
		});
	}
	return items;
}

/** Note prose only — checklist lines are edited in the checklist panel. */
export function getProseBody(body: string): string {
	const lines = normalizeNoteBody(body).split('\n');
	const prose = lines.filter((line) => !isChecklistLine(line));
	return prose.join('\n').replace(/\n{3,}/g, '\n\n');
}

function checklistLinesFromItems(items: Pick<ChecklistLine, 'checked' | 'text'>[]): string[] {
	return items.map((item) => formatChecklistLine(item.checked, item.text));
}

/** Rebuild stored note body from prose + checklist items. */
export function composeNoteBody(
	prose: string,
	items: Pick<ChecklistLine, 'checked' | 'text'>[],
): string {
	const proseTrimmed = prose.replace(/\s+$/, '');
	const checklist = checklistLinesFromItems(items);
	if (checklist.length === 0) return proseTrimmed;
	if (!proseTrimmed) return `${checklist.join('\n')}\n`;
	return `${proseTrimmed}\n\n${checklist.join('\n')}\n`;
}

/** Merge prose edits with checklist lines already in `body`. */
export function mergeProseIntoBody(prose: string, body: string): string {
	return composeNoteBody(prose, parseChecklistLines(body));
}

export function insertProjectTasksIntoNote(
	body: string,
	projectName: string,
	taskNames: string[],
): string {
	const trimmedTasks = taskNames.map((t) => t.trim()).filter(Boolean);
	if (trimmedTasks.length === 0) return body;

	const prose = getProseBody(body).trim();
	const existing = parseChecklistLines(body);
	const header = `### Tasks · ${projectName.trim()}`;
	const nextProse = prose ? `${prose}\n\n${header}` : header;
	const newItems = [
		...existing.map((item) => ({ checked: item.checked, text: item.text })),
		...trimmedTasks.map((text) => ({ checked: false, text })),
	];
	return composeNoteBody(nextProse, newItems);
}

export function toggleChecklistLine(body: string, itemId: number): string {
	const items = parseChecklistLines(body);
	if (!items.some((item) => item.id === itemId)) return body;
	const next = items.map((item) =>
		item.id === itemId ? { ...item, checked: !item.checked } : item,
	);
	return composeNoteBody(getProseBody(body), next);
}

export function setChecklistItemText(body: string, itemId: number, text: string): string {
	const items = parseChecklistLines(body);
	if (!items.some((item) => item.id === itemId)) return body;
	const next = items.map((item) =>
		item.id === itemId ? { ...item, text } : item,
	);
	return composeNoteBody(getProseBody(body), next);
}

export function removeChecklistLine(body: string, itemId: number): string {
	const items = parseChecklistLines(body);
	const next = items.filter((item) => item.id !== itemId);
	return composeNoteBody(getProseBody(body), next);
}

export function addChecklistItem(body: string, text = ''): string {
	const items = parseChecklistLines(body);
	return composeNoteBody(getProseBody(body), [
		...items.map((item) => ({ checked: item.checked, text: item.text })),
		{ checked: false, text },
	]);
}

export function insertChecklistAtCursor(body: string, cursorLine: number): string {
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
