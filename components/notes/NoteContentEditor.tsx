'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import NoteProseEditable, {
	type NoteProseEditableHandle,
} from '@/components/notes/NoteProseEditable';
import NoteTableEditor from '@/components/notes/NoteTableEditor';
import type { NoteTextFormat } from '@/lib/noteFormatting';
import {
	parseNoteContentBlocks,
	serializeNoteContentBlocks,
	type NoteContentBlock,
} from '@/lib/noteTables';

type NoteContentEditorProps = {
	prose: string;
	onProseChange: (prose: string) => void;
	onFocusCapture?: () => void;
	onInsertTodoList?: () => void;
	minHeight?: number | { xs?: number; md?: number };
	compact?: boolean;
	fillHeight?: boolean;
};

export type NoteContentEditorHandle = {
	applyFormat: (format: NoteTextFormat) => void;
	insertAtCursor: (prefix: string) => void;
	insertTable: (columns?: number, dataRows?: number) => void;
	saveSelection: () => void;
	getSelection: () => { start: number; end: number };
	convertSelectionToBulletList: () => void;
	focus: () => void;
};

const NoteContentEditor = React.forwardRef<NoteContentEditorHandle, NoteContentEditorProps>(
	function NoteContentEditor({ prose, onProseChange, onFocusCapture, onInsertTodoList, minHeight, compact, fillHeight }, ref) {
		const lastEmittedRef = React.useRef(prose);
		const [localProse, setLocalProse] = React.useState(prose);
		const proseEditorRef = React.useRef<NoteProseEditableHandle | null>(null);
		const blockEditorRefs = React.useRef<Map<number, NoteProseEditableHandle>>(new Map());
		const activeBlockRef = React.useRef<number | null>(null);

		React.useEffect(() => {
			if (prose !== lastEmittedRef.current) {
				setLocalProse(prose);
				lastEmittedRef.current = prose;
			}
		}, [prose]);

		const blocks = React.useMemo(() => parseNoteContentBlocks(localProse), [localProse]);
		const hasTables = blocks.some((block) => block.type === 'table');

		const commitProse = React.useCallback(
			(next: string) => {
				setLocalProse(next);
				lastEmittedRef.current = next;
				onProseChange(next);
			},
			[onProseChange],
		);

		const updateBlocks = React.useCallback(
			(nextBlocks: NoteContentBlock[]) => {
				commitProse(serializeNoteContentBlocks(nextBlocks));
			},
			[commitProse],
		);

		const updateProseBlock = React.useCallback(
			(blockIndex: number, text: string) => {
				const next = blocks.map((block, index) =>
					index === blockIndex && block.type === 'prose'
						? { ...block, text }
						: block,
				);
				updateBlocks(next);
			},
			[blocks, updateBlocks],
		);

		const updateTableBlock = (blockIndex: number, rows: string[][]) => {
			const next = blocks.map((block, index) =>
				index === blockIndex && block.type === 'table' ? { ...block, rows } : block,
			);
			updateBlocks(next);
		};

		const removeTableBlock = (blockIndex: number) => {
			updateBlocks(blocks.filter((_, index) => index !== blockIndex));
		};

		const getActiveEditor = React.useCallback((): NoteProseEditableHandle | null => {
			if (!hasTables) return proseEditorRef.current;
			if (activeBlockRef.current !== null) {
				return blockEditorRefs.current.get(activeBlockRef.current) ?? null;
			}
			const firstProseIndex = blocks.findIndex((block) => block.type === 'prose');
			if (firstProseIndex >= 0) {
				return blockEditorRefs.current.get(firstProseIndex) ?? null;
			}
			return null;
		}, [blocks, hasTables]);

		React.useImperativeHandle(
			ref,
			() => ({
				applyFormat: (format) => getActiveEditor()?.applyFormat(format),
				insertAtCursor: (prefix) => getActiveEditor()?.insertAtCursor(prefix),
				insertTable: (columns, dataRows) =>
					getActiveEditor()?.insertTable(columns, dataRows),
				saveSelection: () => getActiveEditor()?.saveSelection(),
				getSelection: () =>
					getActiveEditor()?.getSelection() ?? { start: 0, end: 0 },
				convertSelectionToBulletList: () =>
					getActiveEditor()?.convertSelectionToBulletList(),
				focus: () => getActiveEditor()?.focus(),
			}),
			[getActiveEditor],
		);

		if (!hasTables) {
			return (
				<Box
					sx={{
						display: 'flex',
						flexDirection: 'column',
						flex: fillHeight ? 1 : undefined,
						flexShrink: fillHeight ? undefined : 0,
						minHeight: fillHeight ? 0 : undefined,
					}}
				>
					<NoteProseEditable
						ref={proseEditorRef}
						value={localProse}
						onChange={commitProse}
						minHeight={minHeight ?? { xs: 240, md: 320 }}
						compact={compact}
						fillHeight={fillHeight}
						onFocusCapture={onFocusCapture}
						onInsertTodoList={onInsertTodoList}
					/>
				</Box>
			);
		}

		return (
			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					flexShrink: 0,
					minHeight: 0,
					gap: 3,
				}}
			>
				{blocks.map((block, index) => {
					if (block.type === 'table') {
						return (
							<NoteTableEditor
								key={`table-${block.id}`}
								rows={block.rows}
								onChange={(rows) => updateTableBlock(index, rows)}
								onRemove={() => removeTableBlock(index)}
							/>
						);
					}

					return (
						<Box key={`prose-${index}`}>
							<NoteProseEditable
								ref={(handle) => {
									if (handle) blockEditorRefs.current.set(index, handle);
									else blockEditorRefs.current.delete(index);
								}}
								value={block.text}
								onChange={(text) => updateProseBlock(index, text)}
								placeholder={kronaPlaceholders.notes.proseContinue}
								minHeight={72}
								onFocusCapture={() => {
									activeBlockRef.current = index;
									onFocusCapture?.();
								}}
								onInsertTodoList={onInsertTodoList}
							/>
						</Box>
					);
				})}
			</Box>
		);
	},
);

export default NoteContentEditor;
