export const ONBOARDING_DONE_KEY = 'krona-onboarding-done';
export const ONBOARDING_PENDING_COOKIE = 'krona_pending_onboarding';
export const ONBOARDING_QUERY_PARAM = 'onboarding';

export type OnboardingStep = {
	id: string;
	/** `data-tour` attribute value; omit for centered welcome step */
	target?: string;
	title: string;
	body: string;
	placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
};

export const ONBOARDING_STEPS: OnboardingStep[] = [
	{
		id: 'welcome',
		title: 'Welcome to Krona',
		body: 'Your workspace for focus, tasks, notes, and routines. This short tour shows you where everything lives.',
		placement: 'center',
	},
	{
		id: 'header',
		target: 'dashboard-header',
		title: 'Timer at a glance',
		body: 'Start Pomodoro sessions from the header. Switch work, short break, or long break without leaving the dashboard.',
		placement: 'bottom',
	},
	{
		id: 'account',
		target: 'dashboard-account',
		title: 'Navigate the app',
		body: 'Open your profile menu to reach Projects, Settings, Help, and your account.',
		placement: 'bottom',
	},
	{
		id: 'tasks',
		target: 'widget-tasks',
		title: 'Tasks',
		body: 'Search tasks, pick one to track with the timer, add new tasks, and edit from the menu on each row.',
		placement: 'right',
	},
	{
		id: 'timer',
		target: 'widget-timer',
		title: 'Focus timer',
		body: 'Run Pomodoro cycles here. Your selected task time is logged automatically while you work.',
		placement: 'left',
	},
	{
		id: 'notes',
		target: 'widget-notes',
		title: 'Notes',
		body: 'Capture quick thoughts and open the full notes editor for longer writing.',
		placement: 'right',
	},
	{
		id: 'insights',
		target: 'widget-routine',
		title: 'Routine & insights',
		body: 'Check your daily routine, reminders, work hours, and performance summaries from these widgets.',
		placement: 'left',
	},
	{
		id: 'done',
		title: 'You are all set',
		body: 'Hover a widget and use the grip icon to rearrange your dashboard. You can replay this tour anytime from Help.',
		placement: 'center',
	},
];

export function readOnboardingDone(): boolean {
	if (typeof window === 'undefined') return true;
	return localStorage.getItem(ONBOARDING_DONE_KEY) === '1';
}

export function markOnboardingDone() {
	if (typeof window === 'undefined') return;
	localStorage.setItem(ONBOARDING_DONE_KEY, '1');
	document.cookie = `${ONBOARDING_PENDING_COOKIE}=; path=/; max-age=0`;
}

export function hasPendingOnboardingCookie(): boolean {
	if (typeof document === 'undefined') return false;
	return document.cookie.split(';').some((part) => {
		const [name] = part.trim().split('=');
		return name === ONBOARDING_PENDING_COOKIE;
	});
}

export function shouldLaunchOnboarding(searchParams: URLSearchParams): boolean {
	if (readOnboardingDone()) return false;
	if (searchParams.get(ONBOARDING_QUERY_PARAM) === '1') return true;
	if (hasPendingOnboardingCookie()) return true;
	return false;
}
