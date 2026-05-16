/** Deterministic default avatar when the user has no uploaded picture. */
export function defaultAvatarUrl(seed: string): string {
	const safe = encodeURIComponent((seed || 'krona').trim() || 'krona');
	return `https://api.dicebear.com/9.x/notionists/svg?seed=${safe}&backgroundColor=6320de,534fff,15a1f1`;
}
