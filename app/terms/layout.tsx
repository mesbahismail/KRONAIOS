import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export const metadata: Metadata = {
	title: 'Terms of Service — Krona',
	description:
		'Terms of Service for Krona, the all-in-one productivity workspace for freelancers and creators.',
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
