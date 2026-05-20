'use client';

import * as React from 'react';
import LandingTopChrome from './LandingTopChrome';
import LandingHero from './LandingHero';
import LandingReviews from './LandingReviews';
import LandingTrustMetrics from './LandingTrustMetrics';
import LandingFeatures from './LandingFeatures';
import LandingPricing from './LandingPricing';
import LandingFAQ from './LandingFAQ';
import { LandingCTA } from './LandingCTA';
import LandingFooter from './LandingFooter';

export default function LandingPageView() {
	return (
		<>
			<LandingTopChrome />
			<main>
				<LandingHero />
				<LandingReviews />
				<LandingTrustMetrics />
				<LandingFeatures />
				<LandingPricing />
				<LandingFAQ />
				<LandingCTA />
			</main>
			<LandingFooter />
		</>
	);
}
