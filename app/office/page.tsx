import { redirect } from 'next/navigation';

import Background from '@/components/Background';
import Top from '@/components/Top';
import KronaOfficeDashboard from '@/components/office/KronaOfficeDashboard';
import { isKronaOfficeOwner } from '@/lib/kronaOffice';
import { loadOfficeMetrics } from '@/lib/officeMetrics';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export default async function KronaOfficePage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) redirect('/signin');
	if (!isKronaOfficeOwner(user.email)) redirect('/');

	const metrics = await loadOfficeMetrics();

	return (
		<div className="relative min-h-screen overflow-x-hidden">
			<Background />
			<div className="krona-main-content relative z-[1] min-w-0 !w-auto max-w-none overflow-x-hidden">
				<Top title="Krona Office" />
				<div className="w-full min-w-0 px-1 pb-12 pt-4 sm:pt-6">
					<KronaOfficeDashboard initialMetrics={metrics} />
				</div>
			</div>
		</div>
	);
}
