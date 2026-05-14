import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export default function LoginLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
