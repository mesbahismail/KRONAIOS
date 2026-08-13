export const KRONA_THEME_SEASONS = [
	'winter',
	'autumn',
	'spring',
	'summer',
] as const;

export type KronaThemeSeason = (typeof KRONA_THEME_SEASONS)[number];

/** Stored / applied theme. `light`/`dark` are legacy aliases. */
export type KronaThemeMode = KronaThemeSeason | 'light' | 'dark';

export const KRONA_THEME_STORAGE_KEY = 'krona-theme';
export const KRONA_THEME_SEASON_ATTR = 'data-krona-season';

export const KRONA_THEME_LABELS: Record<KronaThemeSeason, string> = {
	winter: 'Winter',
	autumn: 'Autumn',
	spring: 'Spring',
	summer: 'Summer',
};

/** Disc fill — page background tinted with each season’s primary. */
export const KRONA_THEME_PREVIEWS: Record<KronaThemeSeason, string> = {
	winter: 'linear-gradient(145deg, #181818 0%, #080808 100%)',
	autumn: 'linear-gradient(145deg, #1c1650 0%, #141c42 52%, #0c122c 100%)',
	spring: 'linear-gradient(145deg, #f4fbf6 0%, #e4f4ea 52%, #d0e8d8 100%)',
	summer: 'linear-gradient(145deg, #fffdf6 0%, #f6e9c4 48%, #e8d48a 100%)',
};

/** Full-page backgrounds — keep in sync with `app/globals.css` season tokens. */
export const KRONA_THEME_BACKGROUNDS: Record<KronaThemeSeason, string> = {
	winter: 'linear-gradient(135deg, #181818 0%, #080808 100%)',
	autumn:
		'linear-gradient(135deg, #100c24 0%, #1a1748 55%, #12183c 100%)',
	spring:
		'linear-gradient(135deg, #f4fbf6 0%, #e8f5ec 28%, #dcefe3 58%, #d0e8d8 100%)',
	summer:
		'linear-gradient(135deg, #fffdf6 0%, #faf4e4 28%, #f4e8c8 58%, #ecd9a8 100%)',
};

export const KRONA_THEME_TRANSITION_MS = 400;

let themeSettleTimer = 0;

/** Disc primary chip — matches each season’s accent gradient. */
export const KRONA_THEME_PRIMARIES: Record<KronaThemeSeason, string> = {
	winter:
		'linear-gradient(45deg, #3b4452 0%, #4e5968 34%, #636e7d 68%, #7a8492 100%)',
	autumn:
		'linear-gradient(45deg, #6320de 0%, #534fff 34%, #15a1f1 68%, #00bdd3 100%)',
	spring:
		'linear-gradient(45deg, #1b5e3b 0%, #2d8a4e 34%, #4caf70 68%, #8bc34a 100%)',
	summer:
		'linear-gradient(45deg, #8f5f10 0%, #c4921a 34%, #d4af37 68%, #e8c547 100%)',
};

/**
 * Blocking bootstrap for `<html class="dark" data-krona-season>` — runs before
 * paint via `useServerInsertedHTML`.
 */
export const KRONA_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${KRONA_THEME_STORAGE_KEY}');if(t==='light')t='summer';else if(t==='dark'||!t)t='autumn';else if(t!=='winter'&&t!=='autumn'&&t!=='spring'&&t!=='summer')t='autumn';var r=document.documentElement;r.setAttribute('${KRONA_THEME_SEASON_ATTR}',t);if(t==='winter'||t==='autumn')r.classList.add('dark');else r.classList.remove('dark');}catch(e){}})();`;

/** Fired on `window` whenever the app theme changes via `applyKronaTheme`. */
export const KRONA_THEME_CHANGE_EVENT = 'krona:theme-changed';

export type KronaThemeChangeDetail = {
	theme: KronaThemeSeason;
	previous: KronaThemeSeason;
};

export function isKronaThemeSeason(value: string): value is KronaThemeSeason {
	return (KRONA_THEME_SEASONS as readonly string[]).includes(value);
}

export function resolveKronaTheme(
	value: string | null | undefined,
): KronaThemeSeason {
	const v = (value ?? '').toLowerCase().trim();
	if (v === 'winter') return 'winter';
	if (v === 'spring') return 'spring';
	if (v === 'summer' || v === 'light') return 'summer';
	if (v === 'autumn' || v === 'dark') return 'autumn';
	return 'autumn';
}

export function isKronaThemeDark(season: KronaThemeSeason): boolean {
	return season === 'winter' || season === 'autumn';
}

function readStoredTheme(): KronaThemeSeason | null {
	if (typeof window === 'undefined') return null;
	try {
		return resolveKronaTheme(window.localStorage.getItem(KRONA_THEME_STORAGE_KEY));
	} catch {
		return null;
	}
}

/** Current season, falling back to Autumn outside the browser. */
export function getKronaTheme(): KronaThemeSeason {
	if (typeof document === 'undefined') return 'autumn';
	const fromAttr = document.documentElement.getAttribute(KRONA_THEME_SEASON_ATTR);
	if (fromAttr && isKronaThemeSeason(fromAttr)) return fromAttr;
	return readStoredTheme() ?? 'autumn';
}

/**
 * Apply a theme to `<html>`, persist it, and notify listeners (e.g.
 * `KronaThemeSync`, other tabs/components) via a `krona:theme-changed` event.
 */
export function applyKronaTheme(mode: KronaThemeMode): void {
	if (typeof document === 'undefined') return;

	const previous = getKronaTheme();
	const season = resolveKronaTheme(mode);
	if (previous === season) return;

	const root = document.documentElement;
	root.classList.add('krona-theme-settle');
	root.classList.toggle('dark', isKronaThemeDark(season));
	root.setAttribute(KRONA_THEME_SEASON_ATTR, season);

	try {
		window.localStorage.setItem(KRONA_THEME_STORAGE_KEY, season);
	} catch {
		/* ignore (private mode / storage disabled) */
	}

	window.clearTimeout(themeSettleTimer);
	themeSettleTimer = window.setTimeout(() => {
		root.classList.remove('krona-theme-settle');
		themeSettleTimer = 0;
	}, KRONA_THEME_TRANSITION_MS);

	try {
		window.dispatchEvent(
			new CustomEvent<KronaThemeChangeDetail>(KRONA_THEME_CHANGE_EVENT, {
				detail: { theme: season, previous },
			}),
		);
	} catch {
		/* ignore */
	}
}

/** Flip between dark (Autumn) and light (Summer). */
export function toggleKronaTheme(): KronaThemeSeason {
	const next: KronaThemeSeason = isKronaThemeDark(getKronaTheme())
		? 'summer'
		: 'autumn';
	applyKronaTheme(next);
	return next;
}
