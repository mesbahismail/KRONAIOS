'use client';

import { usePathname } from 'next/navigation';
import Footer from '@/components/footer';

const HIDE_FOOTER_PATHS = new Set([
	'/',
	'/landing',
	'/about',
	'/contact',
	'/terms',
	'/privacy',
	'/refund',
	'/account',
	'/profile',
	'/help',
]);

const HIDE_FOOTER_PREFIXES = [
	'/projects',
	'/notes',
	'/challenges',
	'/performance',
	'/routine',
	'/reminders',
	'/settings',
];

export default function FooterVisibility() {
	const pathname = usePathname();
	if (
		HIDE_FOOTER_PATHS.has(pathname) ||
		HIDE_FOOTER_PREFIXES.some((prefix) => pathname.startsWith(prefix))
	) {
		return null;
	}
	return <Footer />;
}
