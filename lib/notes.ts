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

export function noteTitle(title: string, body: string): string {
	const t = title.trim();
	if (t) return t;
	const first = body.split('\n')[0]?.trim() ?? '';
	if (first) return first.slice(0, 80);
	return 'Untitled';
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

/** First line of body for list preview (skips checkbox markers). */
export function noteListPreview(body: string, maxLen = 72): string {
	const lines = body.split('\n');
	for (const line of lines) {
		const trimmed = line.replace(/^- \[[ xX]\]\s*/, '').trim();
		if (trimmed) return notePreview(trimmed, maxLen);
	}
	return notePreview(body, maxLen);
}
