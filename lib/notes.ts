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
