'use client';

import * as React from 'react';
import { Box, IconButton, Input, Typography } from '@mui/joy';
import { Plus, Trash2 } from 'lucide-react';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	kronaControlTextSx,
	kronaSecondaryIconButtonSx,
	kronaWidgetCardSx,
} from '@/lib/kronaStyles';

type NoteTableEditorProps = {
	rows: string[][];
	onChange: (rows: string[][]) => void;
	onRemove: () => void;
};

export default function NoteTableEditor({
	rows,
	onChange,
	onRemove,
}: NoteTableEditorProps) {
	const colCount = Math.max(...rows.map((row) => row.length), 1);

	const updateCell = (rowIndex: number, colIndex: number, value: string) => {
		const next = rows.map((row, ri) =>
			ri === rowIndex
				? row.map((cell, ci) => (ci === colIndex ? value : cell))
				: [...row],
		);
		onChange(next);
	};

	const addRow = () => {
		onChange([...rows, Array(colCount).fill('')]);
	};

	const addColumn = () => {
		onChange(rows.map((row) => [...row, '']));
	};

	const removeRow = (rowIndex: number) => {
		if (rows.length <= 1) return;
		onChange(rows.filter((_, index) => index !== rowIndex));
	};

	return (
		<Box
			sx={{
				...kronaWidgetCardSx,
				height: 'auto',
				maxHeight: 'none',
				overflow: 'visible',
				flexShrink: 0,
				mb: 2,
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					px: 1.5,
					py: 1,
					borderBottom: '1px solid var(--krona-surface-border)',
				}}
			>
				<Typography
					level="body-xs"
					sx={{
						...kronaControlTextSx,
						fontWeight: 600,
						color: 'var(--krona-text-muted)',
						textTransform: 'uppercase',
						letterSpacing: '0.04em',
					}}
				>
					Table
				</Typography>
				<IconButton
					size="sm"
					aria-label="Remove table"
					onClick={onRemove}
					sx={kronaSecondaryIconButtonSx}
				>
					<Trash2 size={16} />
				</IconButton>
			</Box>

			<Box
				sx={{
					overflowX: 'auto',
					WebkitOverflowScrolling: 'touch',
					overscrollBehaviorX: 'contain',
				}}
			>
				<Box
					component="table"
					sx={{
						width: '100%',
						borderCollapse: 'collapse',
						tableLayout: 'fixed',
						minWidth: colCount * 120,
					}}
				>
					<Box component="tbody">
						{rows.map((row, rowIndex) => (
							<Box component="tr" key={rowIndex}>
								{Array.from({ length: colCount }).map((_, colIndex) => (
									<Box
										component="td"
										key={colIndex}
										sx={{
											border: '1px solid var(--krona-surface-border)',
											p: 0,
											verticalAlign: 'top',
											bgcolor:
												rowIndex === 0
													? 'rgba(255, 255, 255, 0.05)'
													: 'transparent',
										}}
									>
										<Input
											className="krona-note-inline"
											value={row[colIndex] ?? ''}
											onChange={(e) =>
												updateCell(rowIndex, colIndex, e.target.value)
											}
											placeholder={
												rowIndex === 0
													? kronaPlaceholders.notes.tableHeader
													: kronaPlaceholders.notes.tableCell
											}
											sx={{
												width: '100%',
												'--Input-radius': '0',
												border: 'none',
												bgcolor: 'transparent',
												boxShadow: 'none',
												minHeight: 40,
												...kronaControlTextSx,
												'& input': {
													color: 'var(--krona-text)',
													fontWeight: rowIndex === 0 ? 600 : 400,
													fontSize: rowIndex === 0 ? 13 : 14,
													py: 1,
													px: 1.25,
												},
											}}
										/>
									</Box>
								))}
							</Box>
						))}
					</Box>
				</Box>
			</Box>

			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					gap: 1,
					px: 1.5,
					py: 1,
					borderTop: '1px solid var(--krona-surface-border)',
				}}
			>
				<Box
					component="button"
					type="button"
					onClick={addRow}
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						gap: 0.5,
						border: 'none',
						background: 'none',
						cursor: 'pointer',
						color: 'var(--krona-text-muted)',
						fontSize: 13,
						fontWeight: 500,
						fontFamily: 'inherit',
						p: 0.5,
						'&:hover': { color: 'var(--krona-text)' },
					}}
				>
					<Plus size={14} />
					Add row
				</Box>
				<Box
					component="button"
					type="button"
					onClick={addColumn}
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						gap: 0.5,
						border: 'none',
						background: 'none',
						cursor: 'pointer',
						color: 'var(--krona-text-muted)',
						fontSize: 13,
						fontWeight: 500,
						fontFamily: 'inherit',
						p: 0.5,
						'&:hover': { color: 'var(--krona-text)' },
					}}
				>
					<Plus size={14} />
					Add column
				</Box>
				{rows.length > 1 ? (
					<Box
						component="button"
						type="button"
						onClick={() => removeRow(rows.length - 1)}
						sx={{
							display: 'inline-flex',
							alignItems: 'center',
							gap: 0.5,
							border: 'none',
							background: 'none',
							cursor: 'pointer',
							color: 'var(--krona-text-muted)',
							fontSize: 13,
							fontWeight: 500,
							fontFamily: 'inherit',
							p: 0.5,
							'&:hover': { color: 'var(--krona-text)' },
						}}
					>
						Remove last row
					</Box>
				) : null}
			</Box>
		</Box>
	);
}
