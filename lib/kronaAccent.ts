/** Solid brand accent — gradients use `--krona-accent-gradient` instead. */
export const KRONA_ACCENT = '#495dfd';

export const KRONA_ACCENT_RGB = '73, 93, 253' as const;

export function kronaAccentRgba(alpha: number): string {
	return `rgba(${KRONA_ACCENT_RGB}, ${alpha})`;
}

export function kronaAccentColorMix(percent: number, base = 'transparent'): string {
	return `color-mix(in srgb, var(--krona-accent) ${percent}%, ${base})`;
}
