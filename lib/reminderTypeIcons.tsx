import type { LucideIcon } from 'lucide-react';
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

const REMINDER_TYPE_ICONS: Record<string, LucideIcon> = {
	Subscription: CreditCard,
	Health: Stethoscope,
	Work: Briefcase,
	Personal: ShoppingCart,
	Vacation: Palmtree,
	Family: Heart,
	Finance: Home,
	project: FolderKanban,
	task: CheckSquare,
};

export function reminderTypeIcon(type: string | null | undefined): LucideIcon {
	if (!type) return Tag;
	return REMINDER_TYPE_ICONS[type] ?? Briefcase;
}
