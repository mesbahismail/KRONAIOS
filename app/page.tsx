import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import DashboardHome from '@/components/dashboard/DashboardHome';
import PostCheckoutActivator from '@/components/subscribe/PostCheckoutActivator';
import { createClient } from '@/utils/supabase/server';

export default async function HomePage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		redirect('/landing');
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
