import type { Metadata } from 'next';

import { LEGAL_SUPPORT_EMAIL, LEGAL_WEBSITE_URL } from '@/lib/legal';
import { KRONA_SOCIAL_LINKS } from '@/lib/kronaSocial';

export const SITE_URL = LEGAL_WEBSITE_URL;
export const SITE_NAME = 'Krona';

/** Primary marketing title — keep in sync with landing hero messaging. */
export const DEFAULT_TITLE =
	'Krona — Stay organized, stay focused, get more done';
export const DEFAULT_DESCRIPTION =
	'Krona helps you manage your daily workload by bringing projects, tasks, focus time, and more into one organized workspace. Free to use.';

export const SHARE_IMAGE = {
	url: '/krona-share.png',
	width: 1024,
	height: 576,
	alt: 'Krona productivity workspace shown on desktop, tablet, and mobile',
} as const;

export const marketingMetadata = ({
	title,
	description,
	path = '/',
	noIndex = false,
}: {
	title: string;
	description: string;
	path?: string;
	noIndex?: boolean;
}): Metadata => {
	const url = new URL(path, SITE_URL).toString();

	return {
		title: {
			absolute: title,
		},
		description,
		alternates: {
			canonical: url,
		},
		openGraph: {
			title,
			description,
			url,
			siteName: SITE_NAME,
			locale: 'en_US',
			type: 'website',
			images: [SHARE_IMAGE],
		},
		twitter: {
			card: 'summary_large_image',
			title,
			description,
			images: [SHARE_IMAGE.url],
		},
		robots: noIndex
			? { index: false, follow: false }
			: { index: true, follow: true },
	};
};

export const organizationJsonLd = {
	'@context': 'https://schema.org',
	'@type': 'Organization',
	name: SITE_NAME,
	url: SITE_URL,
	logo: `${SITE_URL}/logo.svg`,
	email: LEGAL_SUPPORT_EMAIL,
	sameAs: KRONA_SOCIAL_LINKS.map((link) => link.href),
};

export const softwareApplicationJsonLd = {
	'@context': 'https://schema.org',
	'@type': 'SoftwareApplication',
	name: SITE_NAME,
	applicationCategory: 'ProductivityApplication',
	operatingSystem: 'Web',
	url: SITE_URL,
	description: DEFAULT_DESCRIPTION,
	offers: {
		'@type': 'Offer',
		price: '0',
		priceCurrency: 'USD',
		description:
			'Free account with dashboard, tasks, projects, reminders, and focus timer; Pro available with a 7-day trial',
	},
};
