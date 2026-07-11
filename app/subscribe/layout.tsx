import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import AuthPageShell from '@/components/AuthPageShell';

export default function SubscribeLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<MarketingThemeShell>
			<AuthPageShell>{children}</AuthPageShell>
		</MarketingThemeShell>
	);
}
