'use client';

import * as React from 'react';
import { Box, Checkbox, IconButton, Input, Typography } from '@mui/joy';
import { Plus, Trash2 } from 'lucide-react';
import {
	addChecklistItem,
	parseChecklistLines,
	removeChecklistLine,
	setChecklistItemText,
	toggleChecklistLine,
	type ChecklistLine,
} from '@/lib/notes';
import { kronaControlTextSx, kronaSecondaryIconButtonSx, kronaTaskCheckboxSx } from '@/lib/kronaStyles';

export default function NoteChecklistPanel({
	body,
	onBodyChange,
}: {
	body: string;
	onBodyChange: (next: string) => void;
}) {
	const items = React.useMemo(() => parseChecklistLines(body), [body]);

	if (items.length === 0) return null;

	const update = (nextBody: string) => onBodyChange(nextBody);

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mb: 2 }}>
			<Typography
				level="body-xs"
				sx={{
					...kronaControlTextSx,
					color: 'var(--krona-text-muted)',
					fontWeight: 600,
					textTransform: 'uppercase',
					letterSpacing: '0.04em',
				}}
			>
				Checklist
			</Typography>
			{items.map((item: ChecklistLine) => (
				<Box
					key={item.lineIndex}
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1,
						minWidth: 0,
					}}
				>
					<Checkbox
						checked={item.checked}
						onChange={() => update(toggleChecklistLine(body, item.lineIndex))}
						sx={kronaTaskCheckboxSx}
						aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
					/>
					<Input
						value={item.text}
						onChange={(e) =>
							update(setChecklistItemText(body, item.lineIndex, e.target.value))
						}
						placeholder="Task item"
						sx={{
							flex: 1,
							minWidth: 0,
							'--Input-radius': '10px',
							border: '1px solid var(--krona-surface-border)',
							bgcolor: 'transparent',
							boxShadow: 'none',
							...kronaControlTextSx,
							'& input': {
								color: 'var(--krona-text)',
								textDecoration: item.checked ? 'line-through' : 'none',
								opacity: item.checked ? 0.65 : 1,
							},
						}}
					/>
					<IconButton
						size="sm"
						aria-label="Remove checklist item"
						onClick={() => update(removeChecklistLine(body, item.lineIndex))}
						sx={kronaSecondaryIconButtonSx}
					>
						<Trash2 size={16} />
					</IconButton>
				</Box>
			))}
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, pt: 0.25 }}>
				<IconButton
					size="sm"
					aria-label="Add checklist item"
					onClick={() => update(addChecklistItem(body))}
					sx={kronaSecondaryIconButtonSx}
				>
					<Plus size={16} />
				</IconButton>
				<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', ...kronaControlTextSx }}>
					Add item
				</Typography>
			</Box>
		</Box>
	);
}
