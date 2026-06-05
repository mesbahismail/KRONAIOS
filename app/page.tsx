import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import DashboardHome from '@/components/dashboard/DashboardHome';
import PostCheckoutActivator from '@/components/subscribe/PostCheckoutActivator';
import { fetchUserAccessContext, userHasAppAccess } from '@/lib/access';
import { createClient } from '@/utils/supabase/server';

export default async function HomePage({
	searchParams,
}: {
	searchParams: Promise<{ checkout?: string }>;
}) {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		redirect('/landing');
	}

	const params = await searchParams;
	const access = await fetchUserAccessContext(supabase, user.id);
	const hasAccess = userHasAppAccess(access);

	// Admins (and users already activated) should not sit on the post-checkout overlay.
	if (params.checkout === 'success' && hasAccess) {
		redirect('/');
	}

	return (
		<div className="flex min-h-[100dvh] w-full flex-col md:h-[100dvh] md:max-h-[100dvh] md:min-h-0 md:overflow-hidden">
			<Suspense fallback={null}>
				<PostCheckoutActivator />
			</Suspense>
			<DashboardHome />
		</div>
	);
}
