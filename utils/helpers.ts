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
