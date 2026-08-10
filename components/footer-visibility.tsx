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
	'/office',
	'/login',
	'/subscribe',
	'/complete-profile',
]);

const HIDE_FOOTER_PREFIXES = [
	'/projects',
	'/notes',
	'/challenges',
	'/performance',
	'/routine',
	'/reminders',
	'/settings',
	'/office',
	'/signin',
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
