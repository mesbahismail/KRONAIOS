import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { marketingMetadata } from '@/lib/seo';
import { LEGAL_SUPPORT_EMAIL } from '@/lib/legal';

export const metadata: Metadata = marketingMetadata({
	title: 'Contact Krona — Support & questions',
	description: `Get help with Krona. Email ${LEGAL_SUPPORT_EMAIL} for support, billing questions, or product feedback.`,
	path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
	return (
		<MarketingThemeShell>
			<MarketingJsonLd includeFaq={false} />
			{children}
		</MarketingThemeShell>
	);
}
