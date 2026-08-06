import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export default function CompleteProfileLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
