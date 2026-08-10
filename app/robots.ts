import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			{
				userAgent: '*',
				allow: '/',
				disallow: [
					'/api/',
					'/auth/',
					'/account',
					'/profile',
					'/password',
					'/complete-profile',
					'/email-preferences',
					'/billing/',
					'/subscribe',
					'/subscribe/success',
					'/dashboard',
					'/projects',
					'/notes',
					'/routine',
					'/reminders',
					'/challenges',
					'/timer',
					'/performance',
					'/settings',
					'/help',
					'/office',
					'/invoices',
					'/finances',
					'/login',
				],
			},
		],
		sitemap: `${SITE_URL}/sitemap.xml`,
		host: SITE_URL,
	};
}
