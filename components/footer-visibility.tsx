'use client';

import { usePathname } from 'next/navigation';
import Footer from '@/components/footer';

const HIDE_FOOTER_PATHS = new Set([
	'/',
	'/about',
	'/contact',
	'/terms',
	'/account',
	'/profile',
	'/help',
]);

const HIDE_FOOTER_PREFIXES = [
	'/timer',
	'/projects',
	'/boost',
	'/performance',
	'/routine',
	'/invoices',
	'/finances',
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
