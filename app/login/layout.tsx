import type { Metadata } from 'next';

import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'Log in to Krona',
	description: 'Sign in to your Krona account.',
	path: '/signin',
	noIndex: true,
});

export default function LoginLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
