import type { Metadata } from 'next';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';

export const metadata: Metadata = {
	title: 'Refund Policy — Krona',
	description:
		'Krona subscription refund and cancellation policy, including the 7-day free trial and Lemon Squeezy billing.',
};

export default function RefundLayout({ children }: { children: React.ReactNode }) {
	return <MarketingThemeShell>{children}</MarketingThemeShell>;
}
