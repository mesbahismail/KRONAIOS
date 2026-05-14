import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export default function LandingLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
