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
		<div className="flex h-[100dvh] max-h-[100dvh] min-h-0 w-full flex-col overflow-hidden">
			<DashboardHome />
		</div>
	);
}
