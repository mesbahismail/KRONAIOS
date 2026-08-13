import { kronaServerCookieDomain } from '@/lib/acquisition';

export const ONBOARDING_DONE_KEY = 'krona-onboarding-done';
export const ONBOARDING_PENDING_COOKIE = 'krona_pending_onboarding';
export const ONBOARDING_QUERY_PARAM = 'onboarding';
/** Marks a confirmed signup redirect for GA4 `sign_up`. */
export const SIGNUP_CONVERSION_QUERY_PARAM = 'ga_signup';
/** Survives redirects that drop query params (e.g. /complete-profile). */
export const GA_SIGNUP_PENDING_COOKIE = 'krona_pending_ga_signup';
/** Survives GA clearing `krona_pending_ga_signup` so X Lead can still fire. */
export const X_LEAD_PENDING_COOKIE = 'krona_pending_x_lead';

/** Cookie lifetime for pending get-started guide (7 days). */
export const ONBOARDING_PENDING_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export const GA_SIGNUP_PENDING_COOKIE_OPTIONS = {
	path: '/',
	maxAge: 60 * 60,
	sameSite: 'lax' as const,
	httpOnly: false,
	...(kronaServerCookieDomain() ? { domain: kronaServerCookieDomain() } : {}),
};

export const X_LEAD_PENDING_COOKIE_OPTIONS = GA_SIGNUP_PENDING_COOKIE_OPTIONS;

export type OnboardingStepIcon =
	| 'sparkles'
	| 'folderKanban'
	| 'timer'
	| 'trendingUp';

export type OnboardingStep = {
	id: string;
	title: string;
	body: string;
	icon: OnboardingStepIcon;
};

export const ONBOARDING_STEPS: OnboardingStep[] = [
	{
		id: 'welcome',
		icon: 'sparkles',
		title: 'Welcome to Krona',
		body: 'Your all-in-one productivity workspace for organizing work, staying focused, and getting more done.',
	},
	{
		id: 'organize',
		icon: 'folderKanban',
		title: 'Organize Your Work',
		body: 'Create projects, add tasks, and plan your work with deadlines and reminders.',
	},
	{
		id: 'focus',
		icon: 'timer',
		title: 'Stay Focused',
		body: 'Track every work session with the built-in Pomodoro timer and make every hour count.',
	},
	{
		id: 'habits',
		icon: 'trendingUp',
		title: 'Build Better Habits',
		body: 'Use routines, daily challenges, notes, and productivity insights to stay consistent and improve over time.',
	},
];

export function readOnboardingDone(): boolean {
	if (typeof window === 'undefined') return true;
	return localStorage.getItem(ONBOARDING_DONE_KEY) === '1';
}

/** Clear local "done" so a new signup in the same browser can see the tour again. */
export function clearOnboardingDone() {
	if (typeof window === 'undefined') return;
	localStorage.removeItem(ONBOARDING_DONE_KEY);
}

export function markOnboardingDone() {
	if (typeof window === 'undefined') return;
	localStorage.setItem(ONBOARDING_DONE_KEY, '1');
	document.cookie = `${ONBOARDING_PENDING_COOKIE}=; path=/; max-age=0`;
	document.cookie = `${ONBOARDING_PENDING_COOKIE}=; path=/; max-age=0; Domain=.getkrona.app`;
}

export function hasPendingOnboardingCookie(): boolean {
	if (typeof document === 'undefined') return false;
	return document.cookie.split(';').some((part) => {
		const [name] = part.trim().split('=');
		return name === ONBOARDING_PENDING_COOKIE;
	});
}

export function shouldLaunchOnboarding(searchParams: URLSearchParams): boolean {
	// Explicit post-signup signals win over a stale localStorage "done" flag
	// (e.g. deleted account + new signup in the same browser).
	if (searchParams.get(ONBOARDING_QUERY_PARAM) === '1') return true;
	if (hasPendingOnboardingCookie()) return true;
	if (readOnboardingDone()) return false;
	return false;
}

/**
 * Append ?onboarding=1 (and optionally ?ga_signup=1) when destination is home.
 * Deep links keep their path; the pending cookie still covers those.
 */
export function redirectPathForOnboarding(
	next: string,
	options?: { signupConversion?: boolean },
): string {
	const pathOnly = next.split('?')[0] || '/';
	if (pathOnly !== '/') {
		if (!options?.signupConversion) return next;
		const params = new URLSearchParams(
			next.includes('?') ? next.slice(next.indexOf('?') + 1) : '',
		);
		params.set(SIGNUP_CONVERSION_QUERY_PARAM, '1');
		const qs = params.toString();
		return `${pathOnly}?${qs}`;
	}
	const params = new URLSearchParams(
		next.includes('?') ? next.slice(next.indexOf('?') + 1) : '',
	);
	params.set(ONBOARDING_QUERY_PARAM, '1');
	if (options?.signupConversion) {
		params.set(SIGNUP_CONVERSION_QUERY_PARAM, '1');
	}
	const qs = params.toString();
	return qs ? `/?${qs}` : `/?${ONBOARDING_QUERY_PARAM}=1`;
}

/** Cookie options so the client tour can read the pending flag via document.cookie. */
export const ONBOARDING_PENDING_COOKIE_OPTIONS = {
	path: '/',
	maxAge: ONBOARDING_PENDING_MAX_AGE_SEC,
	sameSite: 'lax' as const,
	httpOnly: false,
	...(kronaServerCookieDomain() ? { domain: kronaServerCookieDomain() } : {}),
};
