'use client';

import { usePathname } from 'next/navigation';
import Footer from '@/components/Footer';

const HIDE_FOOTER_PATHS = new Set([
	'/',
	'/about',
	'/contact',
	'/terms',
	'/account',
	'/profile',
	'/help',
]);

export default function FooterVisibility() {
	const pathname = usePathname();
	if (HIDE_FOOTER_PATHS.has(pathname)) {
		return null;
	}
	return <Footer />;
}
