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

/** Opens the account menu during the themes onboarding step. */
export const ONBOARDING_ACCOUNT_MENU_EVENT = 'krona:onboarding-account-menu';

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
	| 'calendar'
	| 'barChart'
	| 'trophy'
	| 'menu'
	| 'user'
	| 'palette';

export type OnboardingPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export type OnboardingStep = {
	id: string;
	title: string;
	body: string;
	icon: OnboardingStepIcon;
	/** CSS selector for spotlight target. Omit for centered welcome card. */
	target?: string;
	placement?: OnboardingPlacement;
	/** Open the profile menu so nested targets (themes) are visible. */
	openAccountMenu?: boolean;
};

export const ONBOARDING_STEPS: OnboardingStep[] = [
	{
		id: 'welcome',
		icon: 'sparkles',
		title: 'Welcome to Krona',
		body: 'Your all-in-one productivity workspace. Let’s take a quick tour of the home screen.',
		placement: 'center',
	},
	{
		id: 'projects',
		icon: 'folderKanban',
		title: 'Projects & tasks',
		body: 'Organize work into projects, add tasks, set priorities, and check things off as you go.',
		target: '[data-tour="widget-tasks"]',
		placement: 'right',
	},
	{
		id: 'timer',
		icon: 'timer',
		title: 'Focus timer',
		body: 'Run Pomodoro sessions here — start, pause, and skip. The same timer stays available in the top bar on every page.',
		target: '[data-tour="widget-timer"]',
		placement: 'left',
	},
	{
		id: 'routines',
		icon: 'calendar',
		title: 'Routines',
		body: 'Build a daily schedule of habits and activities so your day has a clear rhythm.',
		target: '[data-tour="widget-routine"]',
		placement: 'left',
	},
	{
		id: 'performance',
		icon: 'barChart',
		title: 'Performance',
		body: 'See how your focus time is trending so you can improve week over week.',
		target: '[data-tour="widget-performance"]',
		placement: 'left',
	},
	{
		id: 'challenges',
		icon: 'trophy',
		title: 'Daily challenges',
		body: 'Hit today’s challenge from the trophy progress in the top bar — earn momentum and rewards.',
		target: '[data-tour="dashboard-challenges"]',
		placement: 'bottom',
	},
	{
		id: 'menu',
		icon: 'menu',
		title: 'Page menu',
		body: 'Open the menu next to your greeting to jump between Projects, Notes, Routines, Challenges, and more.',
		target: '[data-tour="dashboard-page-menu"]',
		placement: 'bottom',
	},
	{
		id: 'profile',
		icon: 'user',
		title: 'Your profile',
		body: 'Open your avatar for account settings, vacation mode, feedback, and sign out.',
		target: '[data-tour="dashboard-profile-thumbnail"]',
		placement: 'bottom',
	},
	{
		id: 'themes',
		icon: 'palette',
		title: 'Themes',
		body: 'Pick a season theme anytime from your profile menu to change Krona’s look and feel.',
		target: '[data-tour="dashboard-themes"]',
		placement: 'left',
		openAccountMenu: true,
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

export function requestOnboardingAccountMenu(open: boolean) {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(
		new CustomEvent(ONBOARDING_ACCOUNT_MENU_EVENT, { detail: { open } }),
	);
}
