import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { isKronaOfficeOwner } from '@/lib/kronaOffice';
import { createClient } from '@/utils/supabase/server';

export const metadata: Metadata = {
	robots: { index: false, follow: false },
};

export default async function OfficeLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) redirect('/signin');
	if (!isKronaOfficeOwner(user.email)) redirect('/');

	return children;
}
