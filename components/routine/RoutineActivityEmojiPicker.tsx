'use client';

import * as React from 'react';
import { Box, Dropdown, IconButton, Menu, MenuButton } from '@mui/joy';
import { ROUTINE_ACTIVITY_EMOJI_OPTIONS } from '@/lib/routine';
import { kronaMenuSx } from '@/lib/kronaStyles';

type RoutineActivityEmojiPickerProps = {
	emoji: string;
	onEmojiChange: (emoji: string) => void;
	/** Editor row uses dark styling; modal uses light tokens. */
	variant?: 'editor' | 'modal';
};

const editorButtonSx = {
	width: 40,
	height: 40,
	borderRadius: '12px',
	bgcolor: 'var(--krona-overlay-active)',
	fontSize: 22,
	flexShrink: 0,
	color: 'inherit',
	'&:hover': { bgcolor: 'var(--krona-overlay-strong)' },
} as const;

const modalButtonSx = {
	width: 44,
	height: 44,
	borderRadius: '12px',
	border: '1px solid var(--krona-surface-border)',
	bgcolor: 'var(--krona-secondary-bg)',
	fontSize: 24,
	flexShrink: 0,
	color: 'inherit',
	'&:hover': { bgcolor: 'var(--krona-widget-list-item-hover)' },
} as const;

export default function RoutineActivityEmojiPicker({
	emoji,
	onEmojiChange,
	variant = 'editor',
}: RoutineActivityEmojiPickerProps) {
	const [open, setOpen] = React.useState(false);

	return (
		<Dropdown open={open} onOpenChange={(_, isOpen) => setOpen(isOpen)}>
			<MenuButton
				slots={{ root: IconButton }}
				aria-label="Choose activity emoji"
				sx={variant === 'editor' ? editorButtonSx : modalButtonSx}
			>
				{emoji}
			</MenuButton>
			<Menu
				placement="bottom-start"
				sx={{
					...kronaMenuSx,
					p: 1,
					minWidth: 0,
				}}
			>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: 'repeat(6, 1fr)',
						gap: 0.25,
					}}
				>
					{ROUTINE_ACTIVITY_EMOJI_OPTIONS.map((option) => (
						<IconButton
							key={option}
							size="sm"
							aria-label={`Use ${option}`}
							onMouseDown={(event) => {
								event.preventDefault();
								event.stopPropagation();
								onEmojiChange(option);
								setOpen(false);
							}}
							sx={{
								fontSize: 20,
								borderRadius: '10px',
								...(option === emoji
									? {
											bgcolor: 'rgba(73, 93, 253, 0.18)',
											border: '1px solid rgba(73, 93, 253, 0.45)',
										}
									: {}),
							}}
						>
							{option}
						</IconButton>
					))}
				</Box>
			</Menu>
		</Dropdown>
	);
}
