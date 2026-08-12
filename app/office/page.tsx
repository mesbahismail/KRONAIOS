import Background from '@/components/Background';
import Top from '@/components/Top';
import KronaOfficeDashboard from '@/components/office/KronaOfficeDashboard';
import { loadOfficeMetrics } from '@/lib/officeMetrics';

export const dynamic = 'force-dynamic';

export default async function KronaOfficePage() {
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
