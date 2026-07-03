import DashboardHome from '@/components/dashboard/DashboardHome';

export default function DashboardPage() {
	return (
		<div className="flex w-full flex-col lg:h-[100dvh] lg:max-h-[100dvh] lg:min-h-0 lg:overflow-hidden">
			<DashboardHome />
		</div>
	);
}
