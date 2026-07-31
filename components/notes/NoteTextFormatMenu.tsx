'use client';

import { Box, Dropdown, IconButton, ListDivider, Menu, MenuButton, MenuItem, Typography } from '@mui/joy';
import * as React from 'react';
import { Type } from 'lucide-react';
import {
	NOTE_TEXT_FORMAT_OPTIONS,
	type NoteTextFormat,
} from '@/lib/noteFormatting';
import { kronaMenuSx, kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

type NoteTextFormatMenuProps = {
	onPrepare?: () => void;
	onFormat: (format: NoteTextFormat) => void;
	disabled?: boolean;
};

/** Text style picker for note prose (headers, body, bold, italic, etc.). */
export default function NoteTextFormatMenu({
	onPrepare,
	onFormat,
	disabled,
}: NoteTextFormatMenuProps) {
	return (
		<Dropdown>
			<MenuButton
				slots={{ root: IconButton }}
				slotProps={{
					root: {
						size: 'sm',
						disabled,
						'aria-label': 'Text style',
						sx: kronaSecondaryIconButtonSx,
						onMouseDown: (event: React.MouseEvent) => {
							event.preventDefault();
							onPrepare?.();
						},
					},
				}}
			>
				<Type size={16} />
			</MenuButton>
			<Menu placement="bottom-end" sx={{ ...kronaMenuSx, minWidth: 200 }}>
				<MenuItem disabled sx={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}>
					Text style
				</MenuItem>
				{NOTE_TEXT_FORMAT_OPTIONS.flatMap((option) => [
					...(option.dividerBefore
						? [<ListDivider key={`${option.id}-divider`} />]
						: []),
					<MenuItem
						key={option.id}
						onMouseDown={(e) => {
							e.preventDefault();
							e.stopPropagation();
							onPrepare?.();
							onFormat(option.id);
						}}
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: 2,
						}}
					>
						<Typography level="body-sm" sx={{ fontWeight: 600, color: 'var(--krona-text)' }}>
							{option.label}
						</Typography>
						{option.hint ? (
							<Box
								component="span"
								sx={{
									fontSize: 11,
									color: 'var(--krona-text-muted)',
									fontFamily: 'ui-monospace, monospace',
								}}
							>
								{option.hint}
							</Box>
						) : null}
					</MenuItem>,
				])}
			</Menu>
		</Dropdown>
	);
}
