'use client';

import { IconButton, Tooltip } from '@mui/joy';
import { Folder } from 'lucide-react';
import { kronaToggleIconButtonSx } from '@/lib/kronaStyles';

export default function TaskFolderFilterButton({
	active,
	onToggle,
	size = 'sm',
}: {
	active: boolean;
	onToggle: () => void;
	size?: 'sm' | 'md';
}) {
	return (
		<Tooltip title={active ? 'Show all tasks' : 'Browse by project'}>
			<IconButton
				size={size}
				aria-label={active ? 'Show all tasks' : 'Browse by project'}
				aria-pressed={active}
				onClick={onToggle}
				sx={kronaToggleIconButtonSx(active)}
			>
				<Folder size={size === 'md' ? 18 : 16} />
			</IconButton>
		</Tooltip>
	);
}
