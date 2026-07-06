'use client';

import { IconButton, Tooltip } from '@mui/joy';
import { ArrowDownAZ, ArrowDownWideNarrow } from 'lucide-react';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';
import type { DashboardTaskSortKey } from '@/lib/dashboardTaskSort';

export default function TaskSortToggleButton({
	sortBy,
	onToggle,
	size = 'sm',
	disabled = false,
}: {
	sortBy: DashboardTaskSortKey;
	onToggle: () => void;
	size?: 'sm' | 'md';
	disabled?: boolean;
}) {
	const iconSize = size === 'md' ? 18 : 16;
	const isNameSort = sortBy === 'name';
	const label = isNameSort
		? 'Sorted A–Z. Click for newest first'
		: 'Sorted newest first. Click for A–Z';
	const Icon = isNameSort ? ArrowDownAZ : ArrowDownWideNarrow;

	return (
		<Tooltip title={label}>
			<IconButton
				size={size}
				aria-label={label}
				aria-pressed={isNameSort}
				disabled={disabled}
				onClick={onToggle}
				sx={kronaSecondaryIconButtonSx}
			>
				<Icon size={iconSize} />
			</IconButton>
		</Tooltip>
	);
}
