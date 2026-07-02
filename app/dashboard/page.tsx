import DashboardHome from '@/components/dashboard/DashboardHome';

export default function DashboardPage() {
	return (
		<div className="flex min-h-[100dvh] w-full flex-col md:h-[100dvh] md:max-h-[100dvh] md:min-h-0 md:overflow-hidden">
			<DashboardHome />
		</div>
	);
}
