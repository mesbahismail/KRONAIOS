import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
	const now = new Date();

	return [
		{
			url: SITE_URL,
			lastModified: now,
			changeFrequency: 'weekly',
			priority: 1,
		},
		{
			url: `${SITE_URL}/about`,
			lastModified: now,
			changeFrequency: 'monthly',
			priority: 0.6,
		},
		{
			url: `${SITE_URL}/contact`,
			lastModified: now,
			changeFrequency: 'monthly',
			priority: 0.6,
		},
		{
			url: `${SITE_URL}/privacy`,
			lastModified: now,
			changeFrequency: 'yearly',
			priority: 0.3,
		},
		{
			url: `${SITE_URL}/terms`,
			lastModified: now,
			changeFrequency: 'yearly',
			priority: 0.3,
		},
		{
			url: `${SITE_URL}/refund`,
			lastModified: now,
			changeFrequency: 'yearly',
			priority: 0.3,
		},
		{
			url: `${SITE_URL}/login`,
			lastModified: now,
			changeFrequency: 'monthly',
			priority: 0.4,
		},
		{
			url: `${SITE_URL}/signin`,
			lastModified: now,
			changeFrequency: 'monthly',
			priority: 0.4,
		},
	];
}
