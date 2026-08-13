'use client';

import * as React from 'react';
import {
	Box,
	Dropdown,
	IconButton,
	Menu,
	MenuButton,
	MenuItem,
	Tooltip,
} from '@mui/joy';
import { Copy, MoreVertical, Trash2 } from 'lucide-react';
import {
	kronaDeleteMenuItemProps,
	kronaMenuSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';

type NoteMoreMenuProps = {
	onDuplicate: () => void;
	onDelete: () => void;
	disabled?: boolean;
};

export default function NoteMoreMenu({
	onDuplicate,
	onDelete,
	disabled,
}: NoteMoreMenuProps) {
	const [menuOpen, setMenuOpen] = React.useState(false);
	const [tooltipOpen, setTooltipOpen] = React.useState(false);

	return (
		<Tooltip
			title="Note options"
			open={tooltipOpen}
			onOpen={() => {
				if (!menuOpen) setTooltipOpen(true);
			}}
			onClose={() => setTooltipOpen(false)}
			disableHoverListener={menuOpen}
			disableFocusListener={menuOpen}
			disableTouchListener
		>
			<Box component="span" sx={{ display: 'inline-flex' }}>
				<Dropdown
					open={menuOpen}
					onOpenChange={(_, next) => {
						if (next) setTooltipOpen(false);
						setMenuOpen(next);
					}}
				>
					<MenuButton
						slots={{ root: IconButton }}
						slotProps={{
							root: {
								size: 'sm',
								disabled,
								'aria-label': 'Note options',
								sx: kronaSecondaryIconButtonSx,
							},
						}}
					>
						<MoreVertical size={16} />
					</MenuButton>
					<Menu placement="bottom-end" sx={{ ...kronaMenuSx, minWidth: 180 }}>
						<MenuItem
							onClick={onDuplicate}
							sx={{ gap: 1 }}
						>
							<Copy size={14} aria-hidden />
							Duplicate
						</MenuItem>
						<MenuItem onClick={onDelete} {...kronaDeleteMenuItemProps}>
							<Trash2 size={14} aria-hidden style={{ marginRight: 8 }} />
							Delete
						</MenuItem>
					</Menu>
				</Dropdown>
			</Box>
		</Tooltip>
	);
}
