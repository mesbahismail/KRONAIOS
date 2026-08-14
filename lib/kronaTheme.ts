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
	winter: 'linear-gradient(145deg, #121212 0%, #060606 100%)',
	autumn: 'linear-gradient(145deg, #15103c 0%, #0f1532 52%, #090e21 100%)',
	spring: 'linear-gradient(145deg, #0b170f 0%, #08100c 52%, #050e09 100%)',
	summer: 'linear-gradient(145deg, #2b1a08 0%, #181005 52%, #0d0805 100%)',
};

/** Full-page backgrounds — keep in sync with `app/globals.css` season tokens. */
export const KRONA_THEME_BACKGROUNDS: Record<KronaThemeSeason, string> = {
	winter: 'linear-gradient(135deg, #121212 0%, #060606 100%)',
	autumn:
		'linear-gradient(135deg, #0c091b 0%, #141136 55%, #0e122d 100%)',
	spring:
		'linear-gradient(135deg, #08100c 0%, #0b170f 50%, #050e09 100%)',
	summer:
		'radial-gradient(120% 90% at 82% -10%, rgba(255, 156, 46, 0.14) 0%, rgba(255, 122, 26, 0.05) 38%, transparent 68%), linear-gradient(135deg, #181005 0%, #241607 48%, #0d0805 100%)',
};

export const KRONA_THEME_TRANSITION_MS = 400;

let themeSettleTimer = 0;

/** Disc primary chip — matches each season’s accent gradient. */
export const KRONA_THEME_PRIMARIES: Record<KronaThemeSeason, string> = {
	winter:
		'linear-gradient(45deg, #2c2c2c 0%, #3b3b3b 34%, #4b4b4b 68%, #5c5c5c 100%)',
	autumn:
		'linear-gradient(45deg, #6320de 0%, #534fff 34%, #15a1f1 68%, #00bdd3 100%)',
	spring:
		'linear-gradient(45deg, #14532d 0%, #1b7a42 34%, #2d8a4e 68%, #4caf70 100%)',
	summer:
		'linear-gradient(45deg, #8a3f06 0%, #c9700c 34%, #e59a17 68%, #f0bb32 100%)',
};

/**
 * Blocking bootstrap for `<html class="dark" data-krona-season>` — runs before
 * paint via `useServerInsertedHTML`.
 */
export const KRONA_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${KRONA_THEME_STORAGE_KEY}');if(t==='light')t='summer';else if(t==='dark'||!t)t='autumn';else if(t!=='winter'&&t!=='autumn'&&t!=='spring'&&t!=='summer')t='autumn';var r=document.documentElement;r.setAttribute('${KRONA_THEME_SEASON_ATTR}',t);r.classList.add('dark');r.setAttribute('data-joy-color-scheme','dark');try{localStorage.setItem('joy-mode','dark');}catch(e){}}catch(e){}})();`;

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

/** All current seasons use dark chrome (white text on dark surfaces). */
export function isKronaThemeDark(): boolean {
	return true;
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
	root.classList.add('dark');
	root.setAttribute('data-joy-color-scheme', 'dark');
	root.setAttribute(KRONA_THEME_SEASON_ATTR, season);

	try {
		window.localStorage.setItem(KRONA_THEME_STORAGE_KEY, season);
		window.localStorage.setItem('joy-mode', 'dark');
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

/** Flip between Autumn and Summer. */
export function toggleKronaTheme(): KronaThemeSeason {
	const next: KronaThemeSeason =
		getKronaTheme() === 'summer' ? 'autumn' : 'summer';
	applyKronaTheme(next);
	return next;
}
