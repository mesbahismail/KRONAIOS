import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'Krona — Focus timer, projects & performance for freelancers',
	description:
		'Tasks, focus timer, projects, and reminders in one place—for freelancers and creators who are tired of hopping between apps.',
	path: '/',
});

export default function LandingLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<MarketingThemeShell>
			<MarketingJsonLd />
			{children}
		</MarketingThemeShell>
	);
}
