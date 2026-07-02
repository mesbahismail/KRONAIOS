import { redirect } from 'next/navigation';
import DashboardHome from '@/components/dashboard/DashboardHome';
import { createClient } from '@/utils/supabase/server';

export default async function HomePage({
	searchParams,
}: {
	searchParams: Promise<{ checkout?: string; code?: string; next?: string }>;
}) {
	const params = await searchParams;

	if (params.checkout === 'success') {
		redirect('/billing/success');
	}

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
		redirect('/landing');
	}

	return (
		<div className="flex min-h-[100dvh] w-full flex-col md:h-[100dvh] md:max-h-[100dvh] md:min-h-0 md:overflow-hidden">
			<DashboardHome />
		</div>
	);
}
