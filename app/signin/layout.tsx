import AuthPageShell from '@/components/AuthPageShell';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<MarketingThemeShell>
			<AuthPageShell topBarTitle="Sign in">{children}</AuthPageShell>
		</MarketingThemeShell>
	);
}
