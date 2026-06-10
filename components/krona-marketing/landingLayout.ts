/** Landing page horizontal layout: 80px side padding below 1560px; max 1400px centered above. */
export const landingContainerClass = 'krona-landing-container';

const LANDING_WORDMARK_ASPECT = 1128 / 300;

export function landingLogoSrc(theme: 'dark' | 'light') {
	return theme === 'dark' ? '/logo-dark.svg' : '/logo-light.svg';
}

export function landingWordmarkSize(heightPx: number) {
	return {
		width: Math.round(LANDING_WORDMARK_ASPECT * heightPx),
		height: heightPx,
	};
}

/** Navbar wordmark height — shared by landing and auth pages */
export const LANDING_NAV_LOGO_SIZE = landingWordmarkSize(40);
