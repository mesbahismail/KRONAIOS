import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'About Krona — Freelancer focus & project workspace',
	description:
		'What Krona is, who it’s for, and how freelancers and creators use it for focus, projects, and tracking work in one place.',
	path: '/about',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
	return (
		<MarketingThemeShell>
			<MarketingJsonLd includeFaq={false} />
			{children}
		</MarketingThemeShell>
	);
}
