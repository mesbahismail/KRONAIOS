import AuthPageShell from '@/components/AuthPageShell';

export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return <AuthPageShell topBarTitle="Sign in">{children}</AuthPageShell>;
}
