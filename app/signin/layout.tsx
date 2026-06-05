import { Suspense } from 'react';
import AuthPageShell from '@/components/AuthPageShell';
import AuthRedirectToast from '@/components/auth-forms/auth-redirect-toast';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<MarketingThemeShell>
			<AuthPageShell topBarTitle="Sign in">
				<Suspense fallback={null}>
					<AuthRedirectToast />
				</Suspense>
				{children}
			</AuthPageShell>
		</MarketingThemeShell>
	);
}
