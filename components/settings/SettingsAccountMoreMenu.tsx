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
import { LogOut, MoreVertical } from 'lucide-react';
import {
	kronaMenuItemSx,
	kronaMenuSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';

const LOGOUT_RED = '#f87171';

type SettingsAccountMoreMenuProps = {
	onSignOut: () => void;
};

/** Account settings overflow menu — Sign out and future account actions. */
export default function SettingsAccountMoreMenu({
	onSignOut,
}: SettingsAccountMoreMenuProps) {
	const [menuOpen, setMenuOpen] = React.useState(false);
	const [tooltipOpen, setTooltipOpen] = React.useState(false);

	return (
		<Tooltip
			title="More actions"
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
								'aria-label': 'More account actions',
								sx: kronaSecondaryIconButtonSx,
							},
						}}
					>
						<MoreVertical size={16} />
					</MenuButton>
					<Menu placement="bottom-end" sx={{ ...kronaMenuSx, minWidth: 180 }}>
						<MenuItem
							onClick={onSignOut}
							sx={{
								...kronaMenuItemSx,
								gap: 1,
								color: LOGOUT_RED,
								'&:hover': { bgcolor: 'rgba(248, 113, 113, 0.12)' },
							}}
						>
							<LogOut size={14} aria-hidden style={{ color: LOGOUT_RED }} />
							Sign out
						</MenuItem>
					</Menu>
				</Dropdown>
			</Box>
		</Tooltip>
	);
}
