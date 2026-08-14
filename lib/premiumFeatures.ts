/** Premium-only app areas (freemium: everything else is free). */
import { DAILY_CHALLENGES_NAME } from '@/lib/challenges';

export const PREMIUM_FEATURE_KEYS = [
	'reminders',
	'challenges',
	'performance',
	'ai',
] as const;

export type PremiumFeatureKey = (typeof PREMIUM_FEATURE_KEYS)[number];

export const PREMIUM_FEATURE_LABELS: Record<PremiumFeatureKey, string> = {
	reminders: 'Reminders',
	challenges: DAILY_CHALLENGES_NAME,
	performance: 'Performance',
	ai: 'Krona AI',
};

const PREMIUM_PATH_PREFIXES: { prefix: string; feature: PremiumFeatureKey }[] = [
	{ prefix: '/reminders', feature: 'reminders' },
	{ prefix: '/challenges', feature: 'challenges' },
	{ prefix: '/performance', feature: 'performance' },
];

export function isPremiumAppPath(pathname: string): boolean {
	return premiumFeatureKeyFromPath(pathname) != null;
}

export function premiumFeatureKeyFromPath(pathname: string): PremiumFeatureKey | null {
	for (const { prefix, feature } of PREMIUM_PATH_PREFIXES) {
		if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
			return feature;
		}
	}
	return null;
}

/** Subscribe URL for a premium path, or null when the path is free. */
export function subscribeHrefForPath(pathname: string): string | null {
	const feature = premiumFeatureKeyFromPath(pathname);
	return feature ? `/subscribe?feature=${feature}` : null;
}

export function isPremiumFeatureKey(value: string): value is PremiumFeatureKey {
	return (PREMIUM_FEATURE_KEYS as readonly string[]).includes(value);
}

export function premiumFeatureLabel(key: PremiumFeatureKey): string {
	return PREMIUM_FEATURE_LABELS[key];
}

/** Free tier includes dashboard, projects, tasks, settings, help, etc. */
export const FREE_TIER_FEATURES = [
	'Dashboard & timer',
	'Tasks & projects',
	'Account settings',
] as const;

export const PREMIUM_TIER_FEATURES = PREMIUM_FEATURE_KEYS.map(
	(key) => PREMIUM_FEATURE_LABELS[key],
);
