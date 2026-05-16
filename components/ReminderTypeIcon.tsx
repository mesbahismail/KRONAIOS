'use client';

import { reminderTypeIcon } from '@/lib/reminderTypeIcons';

export default function ReminderTypeIcon({
	type,
	size = 16,
	className,
}: {
	type: string | null | undefined;
	size?: number;
	className?: string;
}) {
	const Icon = reminderTypeIcon(type);
	return <Icon size={size} className={className} aria-hidden />;
}
