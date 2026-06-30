/** Parent routes for nested “third step” app screens (e.g. Settings → Account → Change password). */
export const SETTINGS_ACCOUNT_PATH = '/settings?tab=account';

export type NestedNavOrigin = 'settings-account';

const NESTED_NAV_BACK: Record<NestedNavOrigin, string> = {
	'settings-account': SETTINGS_ACCOUNT_PATH,
};

export function nestedNavBackHref(from: string | null | undefined): string | null {
	if (!from) return null;
	return NESTED_NAV_BACK[from as NestedNavOrigin] ?? null;
}

export function passwordPageHref(from: NestedNavOrigin = 'settings-account') {
	return `/password?from=${from}`;
}
