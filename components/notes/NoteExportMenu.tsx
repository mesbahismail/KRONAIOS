'use client';

import * as React from 'react';
import { Box, Dropdown, IconButton, Menu, MenuButton, MenuItem, Tooltip } from '@mui/joy';
import { Download, FileText, FileType } from 'lucide-react';
import { exportNoteAsDoc, exportNoteAsPdf, type NoteExportInput } from '@/lib/noteExport';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import { kronaMenuSx, kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

type NoteExportMenuProps = NoteExportInput & {
	disabled?: boolean;
};

export default function NoteExportMenu({
	title,
	body,
	updatedAt,
	disabled,
}: NoteExportMenuProps) {
	const [exporting, setExporting] = React.useState<'pdf' | 'doc' | null>(null);
	const [menuOpen, setMenuOpen] = React.useState(false);
	const [tooltipOpen, setTooltipOpen] = React.useState(false);

	const runExport = async (format: 'pdf' | 'doc') => {
		if (exporting) return;
		setExporting(format);
		try {
			const input = { title, body, updatedAt };
			if (format === 'doc') {
				exportNoteAsDoc(input);
			} else {
				await exportNoteAsPdf(input);
			}
			showKronaSuccess(
				format === 'pdf' ? 'Note exported as PDF' : 'Note exported as Word document',
			);
		} catch (error) {
			console.warn('[notes] export failed', error);
			showKronaError('Could not export note. Please try again.');
		} finally {
			setExporting(null);
		}
	};

	return (
		<Tooltip
			title="Export note"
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
								disabled: disabled || exporting !== null,
								'aria-label': 'Export note',
								sx: kronaSecondaryIconButtonSx,
							},
						}}
					>
						<Download size={16} />
					</MenuButton>
					<Menu placement="bottom-end" sx={{ ...kronaMenuSx, minWidth: 200 }}>
						<MenuItem disabled sx={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}>
							Export as
						</MenuItem>
						<MenuItem
							onClick={() => void runExport('pdf')}
							disabled={exporting !== null}
							sx={{ gap: 1 }}
						>
							<FileText size={14} />
							PDF (.pdf)
						</MenuItem>
						<MenuItem
							onClick={() => void runExport('doc')}
							disabled={exporting !== null}
							sx={{ gap: 1 }}
						>
							<FileType size={14} />
							Word (.doc)
						</MenuItem>
					</Menu>
				</Dropdown>
			</Box>
		</Tooltip>
	);
}
