import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'About Krona — Freelancer focus & project workspace',
	description:
		'Learn what Krona is, who it’s for, and how it helps freelancers and creators focus, manage projects, and track progress in one workspace.',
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
