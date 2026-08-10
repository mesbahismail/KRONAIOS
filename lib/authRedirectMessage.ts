/**
 * Safe post-auth UI path for OAuth error/status redirects.
 * Only allows known sign-in entry points (blocks open redirects).
 */
export function sanitizeAuthReturnPath(
	path: string | null | undefined,
): string {
	const fallback = '/signin/password_signin';
	if (!path) return fallback;

	const trimmed = path.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
	if (trimmed.includes('\\') || trimmed.includes('@')) return fallback;

	const allowed = new Set([
		'/login',
		'/signin',
		'/signin/password_signin',
		'/signin/email_signin',
		'/signin/signup',
	]);

	return allowed.has(trimmed) ? trimmed : fallback;
}

/** Prefer description from getErrorRedirect / getStatusRedirect query params. */
export function messageFromAuthQuery(params: {
	error?: string | null;
	error_description?: string | null;
	status?: string | null;
	status_description?: string | null;
}): { type: 'error' | 'status'; text: string } | null {
	const error = params.error?.trim();
	const errorDescription = params.error_description?.trim();
	if (error) {
		return {
			type: 'error',
			text: errorDescription || error.replace(/_/g, ' '),
		};
	}

	const status = params.status?.trim();
	const statusDescription = params.status_description?.trim();
	if (status) {
		return {
			type: 'status',
			text: statusDescription || status.replace(/_/g, ' '),
		};
	}

	return null;
}
