'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/joy';
import type { SuggestionProps } from '@tiptap/suggestion';
import { kronaDropdownSurfaceSx, kronaMenuItemSx } from '@/lib/kronaStyles';
import {
	buildNoteSlashMenuRows,
	getSelectableSlashMenuRows,
	type NoteSlashCommandItem,
	type NoteSlashMenuRow,
} from '@/lib/noteSlashCommands';

export type NoteSlashMenuProps = SuggestionProps<NoteSlashCommandItem> & {
	items: NoteSlashCommandItem[];
};

export type NoteSlashMenuHandle = {
	onKeyDown: (props: { event: KeyboardEvent }) => boolean;
};

const NoteSlashMenu = React.forwardRef<NoteSlashMenuHandle, NoteSlashMenuProps>(
	function NoteSlashMenu({ items, command }, ref) {
		const [selectedIndex, setSelectedIndex] = React.useState(0);
		const listRef = React.useRef<HTMLDivElement | null>(null);
		const itemRefs = React.useRef<Map<number, HTMLButtonElement>>(new Map());

		const rows = React.useMemo(() => buildNoteSlashMenuRows(items), [items]);
		const selectableRows = React.useMemo(() => getSelectableSlashMenuRows(rows), [rows]);

		React.useEffect(() => {
			setSelectedIndex(0);
		}, [items]);

		React.useEffect(() => {
			const node = itemRefs.current.get(selectedIndex);
			node?.scrollIntoView({ block: 'nearest' });
		}, [selectedIndex, selectableRows]);

		const selectItem = React.useCallback(
			(item: NoteSlashCommandItem) => {
				command(item);
			},
			[command],
		);

		React.useImperativeHandle(
			ref,
			() => ({
				onKeyDown: ({ event }) => {
					if (selectableRows.length === 0) return false;

					if (event.key === 'ArrowUp') {
						event.preventDefault();
						setSelectedIndex(
							(current) =>
								(current + selectableRows.length - 1) % selectableRows.length,
						);
						return true;
					}
					if (event.key === 'ArrowDown') {
						event.preventDefault();
						setSelectedIndex((current) => (current + 1) % selectableRows.length);
						return true;
					}
					if (event.key === 'Enter') {
						event.preventDefault();
						const item = selectableRows[selectedIndex]?.item;
						if (item) selectItem(item);
						return true;
					}
					return false;
				},
			}),
			[selectItem, selectableRows, selectedIndex],
		);

		return (
			<Box
				className="krona-note-slash-menu"
				sx={{
					...kronaDropdownSurfaceSx,
					position: 'relative',
					minWidth: 260,
					maxWidth: 320,
					boxShadow: '0 16px 48px rgba(0, 0, 0, 0.28)',
					fontFamily: 'Poppins, sans-serif',
				}}
			>
				<Box
					ref={listRef}
					className="krona-note-slash-menu__scroll"
					sx={{
						maxHeight: 300,
						overflowY: 'auto',
						p: 0.75,
						scrollbarWidth: 'thin',
					}}
				>
					{selectableRows.length === 0 ? (
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', px: 1.25, py: 1 }}
						>
							No results
						</Typography>
					) : (
						rows.map((row) => (
							<SlashMenuRow
								key={rowKey(row)}
								row={row}
								selectedIndex={selectedIndex}
								itemRefs={itemRefs}
								onSelect={selectItem}
								onHover={setSelectedIndex}
							/>
						))
					)}
				</Box>
			</Box>
		);
	},
);

function rowKey(row: NoteSlashMenuRow): string {
	if (row.type === 'category') return `category-${row.categoryId}`;
	return `item-${row.item.id}`;
}

function SlashMenuRow({
	row,
	selectedIndex,
	itemRefs,
	onSelect,
	onHover,
}: {
	row: NoteSlashMenuRow;
	selectedIndex: number;
	itemRefs: React.MutableRefObject<Map<number, HTMLButtonElement>>;
	onSelect: (item: NoteSlashCommandItem) => void;
	onHover: (index: number) => void;
}) {
	if (row.type === 'category') {
		return (
			<Typography
				className="krona-note-slash-menu__category"
				level="body-xs"
				sx={{
					px: 1.25,
					pt: row.categoryId === 'text' ? 0.5 : 1,
					pb: 0.5,
					fontSize: 11,
					fontWeight: 700,
					letterSpacing: '0.06em',
					textTransform: 'uppercase',
					color: 'var(--krona-text-muted)',
				}}
			>
				{row.label}
			</Typography>
		);
	}

	const active = row.index === selectedIndex;

	return (
		<Box
			component="button"
			type="button"
			ref={(node: HTMLButtonElement | null) => {
				if (node) itemRefs.current.set(row.index, node);
				else itemRefs.current.delete(row.index);
			}}
			onMouseDown={(event) => {
				event.preventDefault();
				onSelect(row.item);
			}}
			onMouseEnter={() => onHover(row.index)}
			className={
				active ? 'krona-note-slash-menu__item is-active' : 'krona-note-slash-menu__item'
			}
			sx={{
				...kronaMenuItemSx,
				width: '100%',
				border: 'none',
				background: active ? 'var(--krona-secondary-bg)' : 'transparent',
				cursor: 'pointer',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: 2,
				px: 1.25,
				py: 1,
				textAlign: 'left',
				transition: 'background-color 0.12s ease',
				'&:hover': {
					bgcolor: 'var(--krona-secondary-bg)',
				},
			}}
		>
			<Box sx={{ minWidth: 0 }}>
				<Typography level="body-sm" sx={{ fontWeight: 600, color: 'var(--krona-text)' }}>
					{row.item.title}
				</Typography>
				<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mt: 0.25 }}>
					{row.item.description}
				</Typography>
			</Box>
			{row.item.hint ? (
				<Typography
					component="span"
					sx={{
						fontSize: 11,
						color: 'var(--krona-text-muted)',
						fontFamily: 'ui-monospace, monospace',
						flexShrink: 0,
					}}
				>
					{row.item.hint}
				</Typography>
			) : null}
		</Box>
	);
}

export default NoteSlashMenu;
