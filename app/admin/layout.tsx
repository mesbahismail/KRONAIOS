import { redirect } from 'next/navigation';
import { userIsAdmin } from '@/lib/admin';
import { fetchUserAccessContextForUser } from '@/lib/access';
import { createClient } from '@/utils/supabase/server';

export default async function AdminEmailSectionLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) redirect('/signin');
	const access = await fetchUserAccessContextForUser(supabase, user);
	if (!userIsAdmin({ email: access.email, role: access.role })) {
		redirect('/');
	}
	return children;
}
