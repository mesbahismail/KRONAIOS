'use client';

import { IconButton, Tooltip } from '@mui/joy';
import { Repeat2 } from 'lucide-react';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

export default function RepeatableTaskToggleButton({
	active,
	onToggle,
	size = 'sm',
}: {
	active: boolean;
	onToggle: () => void;
	size?: 'sm' | 'md';
}) {
	return (
		<Tooltip title={active ? 'Repeatable daily (on)' : 'Repeatable daily (off)'}>
			<IconButton
				size={size}
				aria-label={active ? 'Repeatable daily (on)' : 'Repeatable daily (off)'}
				aria-pressed={active}
				onClick={onToggle}
				sx={{
					...kronaSecondaryIconButtonSx,
					...(active
						? {
								color: '#fff',
								borderColor: 'color-mix(in srgb, #534fff 55%, transparent)',
								bgcolor: 'color-mix(in srgb, #534fff 28%, transparent)',
								'&:hover': {
									bgcolor: 'color-mix(in srgb, #534fff 36%, transparent)',
								},
							}
						: {}),
				}}
			>
				<Repeat2 size={size === 'md' ? 18 : 16} />
			</IconButton>
		</Tooltip>
	);
}
