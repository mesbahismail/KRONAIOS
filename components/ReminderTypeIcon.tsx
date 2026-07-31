'use client';

import {
	Briefcase,
	CheckSquare,
	CreditCard,
	FolderKanban,
	Heart,
	Home,
	Palmtree,
	ShoppingCart,
	Stethoscope,
	Tag,
} from 'lucide-react';

export default function ReminderTypeIcon({
	type,
	size = 16,
	className,
}: {
	type: string | null | undefined;
	size?: number;
	className?: string;
}) {
	if (type === 'Subscription') return <CreditCard size={size} className={className} aria-hidden />;
	if (type === 'Health') return <Stethoscope size={size} className={className} aria-hidden />;
	if (type === 'Work') return <Briefcase size={size} className={className} aria-hidden />;
	if (type === 'Personal') return <ShoppingCart size={size} className={className} aria-hidden />;
	if (type === 'Vacation') return <Palmtree size={size} className={className} aria-hidden />;
	if (type === 'Family') return <Heart size={size} className={className} aria-hidden />;
	if (type === 'Finance') return <Home size={size} className={className} aria-hidden />;
	if (type === 'project') return <FolderKanban size={size} className={className} aria-hidden />;
	if (type === 'task') return <CheckSquare size={size} className={className} aria-hidden />;
	return <Tag size={size} className={className} aria-hidden />;
}
