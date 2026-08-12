export type KronaThemeMode = 'light' | 'dark';

export const KRONA_THEME_STORAGE_KEY = 'krona-theme';

/**
 * Blocking bootstrap for `<html class="dark">` — runs before paint via
 * `useServerInsertedHTML` (avoids React 19 `next/script` client warnings).
 */
export const KRONA_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${KRONA_THEME_STORAGE_KEY}');var r=document.documentElement;if(t==='light')r.classList.remove('dark');else if(t==='dark')r.classList.add('dark');}catch(e){}})();`;

/** Fired on `window` whenever the app theme changes via `applyKronaTheme`. */
export const KRONA_THEME_CHANGE_EVENT = 'krona:theme-changed';

export type KronaThemeChangeDetail = {
	theme: KronaThemeMode;
};

function isDarkMode(): boolean {
	if (typeof document === 'undefined') return true;
	return document.documentElement.classList.contains('dark');
}

/** Current theme, falling back to `dark` outside the browser. */
export function getKronaTheme(): KronaThemeMode {
	return isDarkMode() ? 'dark' : 'light';
}

/**
 * Apply a theme to `<html>`, persist it, and notify listeners (e.g.
 * `KronaThemeSync`, other tabs/components) via a `krona:theme-changed` event.
 */
export function applyKronaTheme(mode: KronaThemeMode): void {
	if (typeof document === 'undefined') return;

	const dark = mode === 'dark';
	document.documentElement.classList.toggle('dark', dark);

	try {
		window.localStorage.setItem(KRONA_THEME_STORAGE_KEY, mode);
	} catch {
		/* ignore (private mode / storage disabled) */
	}

	try {
		window.dispatchEvent(
			new CustomEvent<KronaThemeChangeDetail>(KRONA_THEME_CHANGE_EVENT, {
				detail: { theme: mode },
			}),
		);
	} catch {
		/* ignore */
	}
}

/** Flip between light/dark, applying and returning the new theme. */
export function toggleKronaTheme(): KronaThemeMode {
	const next: KronaThemeMode = getKronaTheme() === 'dark' ? 'light' : 'dark';
	applyKronaTheme(next);
	return next;
}
