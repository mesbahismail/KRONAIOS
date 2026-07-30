import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export const metadata: Metadata = {
	title: 'Privacy Policy',
	description:
		'How Krona collects, uses, and protects your data across tasks, projects, billing, and workspace features.',
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
