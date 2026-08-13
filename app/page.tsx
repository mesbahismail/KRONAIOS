import DashboardHome from '@/components/dashboard/DashboardHome';
import DashboardViewportShell from '@/components/dashboard/DashboardViewportShell';
import LandingPageView from '@/components/krona-marketing/LandingPageView';
import MarketingThemeShell from '@/components/krona-marketing/MarketingThemeShell';
import MarketingJsonLd from '@/components/krona-marketing/MarketingJsonLd';
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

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
		return (
			<MarketingThemeShell>
				<MarketingJsonLd />
				<LandingPageView />
			</MarketingThemeShell>
		);
	}

	return (
		<DashboardViewportShell>
			<DashboardHome />
		</DashboardViewportShell>
	);
}
