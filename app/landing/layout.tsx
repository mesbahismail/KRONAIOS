import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import {
	DEFAULT_DESCRIPTION,
	DEFAULT_TITLE,
	marketingMetadata,
} from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: DEFAULT_TITLE,
	description: DEFAULT_DESCRIPTION,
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
