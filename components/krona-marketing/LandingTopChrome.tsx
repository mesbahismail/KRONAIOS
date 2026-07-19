'use client';

import LandingNavbar from './LandingNavbar';

/** Sticky landing navigation — stays visible while the page scrolls. */
export default function LandingTopChrome() {
	return (
		<div className="krona-landing-top-chrome sticky top-0 z-50 w-full">
			<LandingNavbar />
		</div>
	);
}
