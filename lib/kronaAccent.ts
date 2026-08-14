/** Brand hex for email/marketing. In-app UI must use `var(--krona-accent)`. */
export const KRONA_ACCENT = '#495dfd';

export const KRONA_ACCENT_RGB = '73, 93, 253' as const;

export function kronaAccentRgba(alpha: number): string {
	return kronaAccentColorMix(Math.round(alpha * 100));
}

export function kronaAccentColorMix(percent: number, base = 'transparent'): string {
	return `color-mix(in srgb, var(--krona-accent) ${percent}%, ${base})`;
}

/** Joy primary palette bound to season tokens instead of fixed indigo. */
export const KRONA_JOY_PRIMARY = {
	50: 'var(--krona-accent-08)',
	100: 'var(--krona-accent-12)',
	200: 'var(--krona-accent-16)',
	300: 'var(--krona-accent-22)',
	400: 'var(--krona-accent-36)',
	500: 'var(--krona-accent)',
	600: 'var(--krona-accent)',
	700: 'var(--krona-accent)',
	800: 'var(--krona-accent-stop-0)',
	900: 'var(--krona-accent-stop-0)',
} as const;
