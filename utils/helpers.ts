const PRODUCTION_SITE_ORIGIN = 'https://www.getkrona.app';

/** Production site origin from NEXT_PUBLIC_SITE_URL (avoids www / apex cookie mismatches). */
export function getCanonicalSiteOrigin(): string {
	const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
	if (site) {
		const normalized = site.replace(/\/+$/, '');
		const withProto = normalized.includes('http')
			? normalized
			: `https://${normalized}`;
		// Never treat a Vercel preview host as the canonical site.
		if (!isVercelDeploymentHost(withProto)) {
			return withProto;
		}
	}
	// Do not fall back to VERCEL_URL — that mints auth sessions on preview URLs
	// and makes getkrona.app look "logged out".
	return PRODUCTION_SITE_ORIGIN;
}

function isVercelDeploymentHost(originOrUrl: string): boolean {
	try {
		const host = new URL(
			originOrUrl.includes('http') ? originOrUrl : `https://${originOrUrl}`,
		).hostname.toLowerCase();
		return host.endsWith('.vercel.app');
	} catch {
		return false;
	}
}

/** Auth redirect base — never keep users on ephemeral Vercel preview hosts. */
export function getAuthRedirectOrigin(requestOrigin?: string): string {
	const live = requestOrigin?.replace(/\/+$/, '');
	if (live && isLocalAuthOrigin(live)) {
		return live;
	}
	if (live && !isVercelDeploymentHost(live)) {
		// Apex/www of the real product are fine; still prefer canonical when set.
		const canonical = getCanonicalSiteOrigin();
		try {
			const liveHost = new URL(live).hostname.replace(/^www\./, '');
			const canonicalHost = new URL(canonical).hostname.replace(/^www\./, '');
			if (liveHost === canonicalHost) {
				return canonical;
			}
		} catch {
			/* fall through */
		}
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
 * Localhost keeps the request origin; everything else (including Vercel
 * previews) uses the canonical production site so sessions land on getkrona.app.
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
	const base = getOAuthCookieOrigin(requestOrigin);
	return `${base}/auth/oauth-callback`;
}

export const getURL = (path: string = '') => {
	path = path.replace(/^\/+/, '');

	// In the browser, prefer canonical production for auth-sensitive flows when
	// the tab is on a Vercel preview; otherwise keep the live origin.
	if (typeof window !== 'undefined' && window.location?.origin) {
		const origin = window.location.origin.replace(/\/+$/, '');
		const resolved = isVercelDeploymentHost(origin)
			? getCanonicalSiteOrigin()
			: origin;
		return path ? `${resolved}/${path}` : resolved;
	}

	// Server / RSC: prefer explicit site URL. Never use VERCEL_URL for app links.
	let url =
		process?.env?.NEXT_PUBLIC_SITE_URL &&
		process.env.NEXT_PUBLIC_SITE_URL.trim() !== ''
			? process.env.NEXT_PUBLIC_SITE_URL
			: PRODUCTION_SITE_ORIGIN;

	url = url.replace(/\/+$/, '');
	url = url.includes('http') ? url : `https://${url}`;
	if (isVercelDeploymentHost(url)) {
		url = PRODUCTION_SITE_ORIGIN;
	}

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
