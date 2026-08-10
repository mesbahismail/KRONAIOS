import type { Metadata } from 'next';

import AuthPageShell from '@/components/AuthPageShell';
import AuthRedirectToast from '@/components/auth-forms/auth-redirect-toast';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import { marketingMetadata } from '@/lib/seo';

export const metadata: Metadata = marketingMetadata({
	title: 'Sign in to Krona',
	description: 'Sign in or create a free Krona account to manage projects, tasks, and focus time in one workspace.',
	path: '/signin',
});

export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<MarketingThemeShell>
			<AuthPageShell>
				{/* Banner + toast for OAuth / magic-link error query params */}
				<AuthRedirectToast />
				{children}
			</AuthPageShell>
		</MarketingThemeShell>
	);
}
