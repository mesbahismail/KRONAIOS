import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'About Krona — One workspace for projects, tasks & focus',
	description:
		'Learn what Krona is and how remote workers stay organized with projects, tasks, focus time, and more in one workspace.',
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
