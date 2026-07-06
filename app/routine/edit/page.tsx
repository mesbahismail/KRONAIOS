'use client';

import dynamic from 'next/dynamic';
import { RoutineEditorRouteSkeleton } from '@/components/krona/KronaPageSkeletons';

const RoutineEditorPage = dynamic(
	() => import('@/components/routine/RoutineEditorPage'),
	{
		loading: () => <RoutineEditorRouteSkeleton />,
	},
);

export default function RoutineEditRoute() {
	return <RoutineEditorPage />;
}
