/** Production site origin from NEXT_PUBLIC_SITE_URL (avoids www / apex cookie mismatches). */
export function getCanonicalSiteOrigin(): string {
	const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
	if (site) {
		const normalized = site.replace(/\/+$/, '');
		return normalized.includes('http') ? normalized : `https://${normalized}`;
	}
	return getURL('');
}

/** Auth redirect base — prefer the live request origin so PKCE cookies match the callback. */
export function getAuthRedirectOrigin(requestOrigin?: string): string {
	if (requestOrigin) {
		return requestOrigin.replace(/\/+$/, '');
	}
	return getCanonicalSiteOrigin();
}

function isLocalAuthOrigin(origin: string): boolean {
	try {
		const { hostname } = new URL(origin);
		return (
			hostname === 'localhost' ||
			hostname === '127.0.0.1' ||
			hostname === '[::1]' ||
			hostname.endsWith('.localhost')
		);
	} catch {
		return false;
	}
}

/**
 * Host that must own PKCE cookies for OAuth.
 * Localhost keeps the request origin; production always uses NEXT_PUBLIC_SITE_URL
 * so apex ↔ www never drops the code verifier (common Incognito failure).
 */
export function getOAuthCookieOrigin(requestOrigin?: string): string {
	const live = requestOrigin?.replace(/\/+$/, '');
	if (live && isLocalAuthOrigin(live)) {
		return live;
	}
	return getCanonicalSiteOrigin();
}

export function getAuthCallbackURL(requestOrigin?: string): string {
	const base = getAuthRedirectOrigin(requestOrigin);
	return `${base}/auth/callback`;
}

/** OAuth (Google etc.) — server route exchanges code using PKCE verifier cookies from the browser. */
export function getOAuthCallbackURL(requestOrigin?: string): string {
	const base = getAuthRedirectOrigin(requestOrigin);
	return `${base}/auth/oauth-callback`;
}

export const getURL = (path: string = '') => {
	path = path.replace(/^\/+/, '');

	// In the browser, always use the current origin so OAuth/magic-link redirects work on
	// Vercel without requiring NEXT_PUBLIC_VERCEL_URL in the client bundle.
	if (typeof window !== 'undefined' && window.location?.origin) {
		const origin = window.location.origin.replace(/\/+$/, '');
		return path ? `${origin}/${path}` : origin;
	}

	// Server / RSC: prefer explicit site URL, then Vercel public URL, then VERCEL_URL (server-only on Vercel).
	let url =
		process?.env?.NEXT_PUBLIC_SITE_URL &&
		process.env.NEXT_PUBLIC_SITE_URL.trim() !== ''
			? process.env.NEXT_PUBLIC_SITE_URL
			: process?.env?.NEXT_PUBLIC_VERCEL_URL &&
				  process.env.NEXT_PUBLIC_VERCEL_URL.trim() !== ''
				? process.env.NEXT_PUBLIC_VERCEL_URL
				: process?.env?.VERCEL_URL && process.env.VERCEL_URL.trim() !== ''
					? process.env.VERCEL_URL
					: 'http://localhost:3000/';

	url = url.replace(/\/+$/, '');
	url = url.includes('http') ? url : `https://${url}`;

	return path ? `${url}/${path}` : url;
};

/** Turn generic Node/fetch errors from Supabase into actionable copy for server actions */
export function formatAuthNetworkError(message: string): string {
	const m = message.toLowerCase();
	if (
		m.includes('fetch failed') ||
		m.includes('failed to fetch') ||
		m.includes('networkerror') ||
		m.includes('network request failed') ||
		m.includes('econnrefused') ||
		m.includes('enotfound') ||
		m.includes('getaddrinfo') ||
		m.includes('certificate') ||
		m.includes('ssl')
	) {
		return (
			'Cannot reach Supabase from the server. Check Vercel → Environment Variables: ' +
			'NEXT_PUBLIC_SUPABASE_URL must be your exact Project URL (https://<ref>.supabase.co from Supabase → Settings → API), ' +
			'and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY must match that project. ' +
			'Redeploy after saving env. A wrong hostname causes DNS errors and "fetch failed".'
		);
	}
	return message;
}

export const calculateTrialEndUnixTimestamp = (
	trialPeriodDays: number | null | undefined,
) => {
	// Check if trialPeriodDays is null, undefined, or less than 2 days
	if (
		trialPeriodDays === null ||
		trialPeriodDays === undefined ||
		trialPeriodDays < 2
	) {
		return undefined;
	}

	const currentDate = new Date(); // Current date and time
	const trialEnd = new Date(
		currentDate.getTime() + (trialPeriodDays + 1) * 24 * 60 * 60 * 1000,
	); // Add trial days
	return Math.floor(trialEnd.getTime() / 1000); // Convert to Unix timestamp in seconds
};

const toastKeyMap: { [key: string]: string[] } = {
	status: ['status', 'status_description'],
	error: ['error', 'error_description'],
};

const getToastRedirect = (
	path: string,
	toastType: string,
	toastName: string,
	toastDescription: string = '',
	disableButton: boolean = false,
	arbitraryParams: string = '',
): string => {
	const [nameKey, descriptionKey] = toastKeyMap[toastType];

	let redirectPath = `${path}?${nameKey}=${encodeURIComponent(toastName)}`;

	if (toastDescription) {
		redirectPath += `&${descriptionKey}=${encodeURIComponent(
			toastDescription,
		)}`;
	}

	if (disableButton) {
		redirectPath += `&disable_button=true`;
	}

	if (arbitraryParams) {
		redirectPath += `&${arbitraryParams}`;
	}

	return redirectPath;
};

export const getStatusRedirect = (
	path: string,
	statusName: string,
	statusDescription: string = '',
	disableButton: boolean = false,
	arbitraryParams: string = '',
) =>
	getToastRedirect(
		path,
		'status',
		statusName,
		statusDescription,
		disableButton,
		arbitraryParams,
	);

export const getErrorRedirect = (
	path: string,
	errorName: string,
	errorDescription: string = '',
	disableButton: boolean = false,
	arbitraryParams: string = '',
) =>
	getToastRedirect(
		path,
		'error',
		errorName,
		errorDescription,
		disableButton,
		arbitraryParams,
	);
