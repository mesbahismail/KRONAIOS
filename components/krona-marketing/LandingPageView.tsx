'use client';

import * as React from 'react';
import LandingNavbar from './LandingNavbar';
import LandingHero from './LandingHero';
import LandingFeatures from './LandingFeatures';
import LandingReviews from './LandingReviews';
import LandingFAQ from './LandingFAQ';
import { LandingCTA } from './LandingCTA';
import LandingFooter from './LandingFooter';

export default function LandingPageView() {
	return (
		<>
			<LandingNavbar />
			<main>
				<LandingHero />
				<LandingFeatures />
				<LandingReviews />
				<LandingFAQ />
				<LandingCTA />
			</main>
			<LandingFooter />
		</>
	);
}
