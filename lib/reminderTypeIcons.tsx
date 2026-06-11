import type { LucideIcon } from 'lucide-react';
import {
	Briefcase,
	CheckSquare,
	FolderKanban,
	Heart,
	Home,
	ShoppingCart,
	Stethoscope,
	Tag,
} from 'lucide-react';

const REMINDER_TYPE_ICONS: Record<string, LucideIcon> = {
	Health: Stethoscope,
	Work: Briefcase,
	Personal: ShoppingCart,
	Family: Heart,
	Finance: Home,
	project: FolderKanban,
	task: CheckSquare,
};

export function reminderTypeIcon(type: string | null | undefined): LucideIcon {
	if (!type) return Tag;
	return REMINDER_TYPE_ICONS[type] ?? Briefcase;
}
