'use client';

import * as React from 'react';
import LandingTopChrome from './LandingTopChrome';
import LandingHero from './LandingHero';
import LandingReviews from './LandingReviews';
import LandingTrustMetrics from './LandingTrustMetrics';
import LandingFeatures from './LandingFeatures';
import LandingFAQ from './LandingFAQ';
import { LandingCTA } from './LandingCTA';
import LandingFooter from './LandingFooter';
import LandingStickyCta from './LandingStickyCta';

export default function LandingPageView() {
	return (
		<>
			<LandingTopChrome />
			<main className="krona-landing-main overflow-x-clip">
				<LandingHero />
				<LandingReviews />
				<LandingTrustMetrics />
				<LandingFeatures />
				<LandingFAQ />
				<LandingCTA />
			</main>
			<LandingFooter />
			<LandingStickyCta />
		</>
	);
}
