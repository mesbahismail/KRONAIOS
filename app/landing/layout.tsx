import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'Krona — Focus timer, projects & performance for freelancers',
	description:
		'Organize focus sessions, projects, tasks, notes, and routines in one premium workspace built for freelancers and creators.',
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
