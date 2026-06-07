import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import DashboardHome from '@/components/dashboard/DashboardHome';
import PostCheckoutActivator from '@/components/subscribe/PostCheckoutActivator';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { createClient } from '@/utils/supabase/server';

export default async function HomePage({
	searchParams,
}: {
	searchParams: Promise<{ checkout?: string; code?: string; next?: string }>;
}) {
	const params = await searchParams;

	if (params.code) {
		const qp = new URLSearchParams({ code: params.code });
		if (params.next) qp.set('next', params.next);
		redirect(`/auth/oauth-callback?${qp.toString()}`);
	}

	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		if (params.checkout === 'success') {
			redirect('/signin');
		}
		redirect('/landing');
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	const isAdmin = userIsAdmin({ email: access.email, role: access.role });
	const hasAccess = userHasAppAccess(access);
	const isPostCheckout = params.checkout === 'success';

	// Admins never use the post-checkout activation flow.
	if (isPostCheckout && (hasAccess || isAdmin)) {
		redirect('/');
	}

	return (
		<div className="flex min-h-[100dvh] w-full flex-col md:h-[100dvh] md:max-h-[100dvh] md:min-h-0 md:overflow-hidden">
			{isPostCheckout && !hasAccess && !isAdmin ? (
				<Suspense fallback={null}>
					<PostCheckoutActivator />
				</Suspense>
			) : null}
			<DashboardHome />
		</div>
	);
}
