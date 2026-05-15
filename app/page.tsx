import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import DashboardHome from '@/components/dashboard/DashboardHome';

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
			<DashboardHome />
		</div>
	);
}
