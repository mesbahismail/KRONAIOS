'use client';

import dynamic from 'next/dynamic';
import { RoutineRouteSkeleton } from '@/components/krona/KronaPageSkeletons';

const RoutineViewPage = dynamic(() => import('@/components/routine/RoutineViewPage'), {
	loading: () => <RoutineRouteSkeleton />,
});

export default function RoutineRoute() {
	return <RoutineViewPage />;
}
