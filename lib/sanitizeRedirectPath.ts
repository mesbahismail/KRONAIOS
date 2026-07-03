/**
 * Safe in-app redirect target (blocks open redirects and protocol-relative URLs).
 */
export function sanitizeRedirectPath(next: string | null | undefined): string {
	if (!next) return '/';

	const trimmed = next.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
		return '/';
	}

	// Reject backslashes, @-prefixed paths, and encoded bypass attempts.
	if (
		trimmed.includes('\\') ||
		trimmed.includes('@') ||
		/%2f|%5c|%40/i.test(trimmed)
	) {
		return '/';
	}

	return trimmed;
}
