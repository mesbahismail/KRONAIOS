'use client';

import * as React from 'react';
import { Box, Textarea } from '@mui/joy';
import NoteTableEditor from '@/components/notes/NoteTableEditor';
import {
	applyNoteTextFormat,
	type NoteTextFormat,
} from '@/lib/noteFormatting';
import {
	parseNoteContentBlocks,
	serializeNoteContentBlocks,
	type NoteContentBlock,
} from '@/lib/noteTables';

type NoteContentEditorProps = {
	prose: string;
	onProseChange: (prose: string) => void;
};

export type NoteContentEditorHandle = {
	applyFormat: (format: NoteTextFormat) => void;
	insertAtCursor: (prefix: string) => void;
	focus: () => void;
};

function resizeNoteTextarea(textarea: HTMLTextAreaElement) {
	textarea.style.height = 'auto';
	textarea.style.height = `${textarea.scrollHeight}px`;
}

function insertPrefixAtCursor(textarea: HTMLTextAreaElement, prefix: string): string {
	const start = textarea.selectionStart;
	const end = textarea.selectionEnd;
	const before = textarea.value.slice(0, start);
	const after = textarea.value.slice(end);
	const lineStart = before.lastIndexOf('\n') + 1;
	const needsNewline = lineStart > 0 && before[lineStart - 1] !== '\n' && start > 0;
	const insert = `${needsNewline ? '\n' : ''}${prefix}`;
	const next = before + insert + after;
	textarea.value = next;
	const pos = start + insert.length;
	textarea.selectionStart = textarea.selectionEnd = pos;
	textarea.focus();
	return next;
}

	const NoteContentEditor = React.forwardRef<NoteContentEditorHandle, NoteContentEditorProps>(
	function NoteContentEditor({ prose, onProseChange }, ref) {
		const blocks = React.useMemo(() => parseNoteContentBlocks(prose), [prose]);
		const containerRef = React.useRef<HTMLDivElement | null>(null);
		const activeBlockRef = React.useRef<{ index: number; el: HTMLTextAreaElement } | null>(
			null,
		);
		const blocksRef = React.useRef(blocks);
		blocksRef.current = blocks;

		const updateBlocks = React.useCallback(
			(nextBlocks: NoteContentBlock[]) => {
				onProseChange(serializeNoteContentBlocks(nextBlocks));
			},
			[onProseChange],
		);

		const updateProseBlock = React.useCallback(
			(blockIndex: number, text: string) => {
				const next = blocksRef.current.map((block, index) =>
					index === blockIndex && block.type === 'prose'
						? { ...block, text }
						: block,
				);
				updateBlocks(next);
			},
			[updateBlocks],
		);

		const updateTableBlock = (blockIndex: number, rows: string[][]) => {
			const next = blocksRef.current.map((block, index) =>
				index === blockIndex && block.type === 'table'
					? { ...block, rows }
					: block,
			);
			updateBlocks(next);
		};

		const removeTableBlock = (blockIndex: number) => {
			updateBlocks(blocksRef.current.filter((_, index) => index !== blockIndex));
		};

		const getActiveTarget = React.useCallback(() => {
			if (activeBlockRef.current) return activeBlockRef.current;
			const firstProseIndex = blocksRef.current.findIndex((block) => block.type === 'prose');
			if (firstProseIndex < 0) return null;
			return { index: firstProseIndex, el: null as HTMLTextAreaElement | null };
		}, []);

		React.useImperativeHandle(
			ref,
			() => ({
				applyFormat: (format: NoteTextFormat) => {
					const target = getActiveTarget();
					if (!target) return;
					const { index, el } = target;
					const block = blocksRef.current[index];
					if (block?.type !== 'prose') return;

					const start = el?.selectionStart ?? block.text.length;
					const end = el?.selectionEnd ?? block.text.length;
					const result = applyNoteTextFormat(block.text, start, end, format);
					updateProseBlock(index, result.text);

					if (el) {
						requestAnimationFrame(() => {
							el.focus();
							el.selectionStart = result.selectionStart;
							el.selectionEnd = result.selectionEnd;
						});
					}
				},
				insertAtCursor: (prefix: string) => {
					const target = getActiveTarget();
					if (!target) return;
					const { index, el } = target;
					const block = blocksRef.current[index];
					if (block?.type !== 'prose') return;

					let next: string;
					let cursor = block.text.length;
					if (el) {
						next = insertPrefixAtCursor(el, prefix);
						cursor = el.selectionStart;
					} else {
						next = block.text ? `${block.text}\n${prefix}` : prefix;
						cursor = next.length;
					}
					updateProseBlock(index, next);
					if (el) {
						requestAnimationFrame(() => {
							el.focus();
							el.selectionStart = cursor;
							el.selectionEnd = cursor;
						});
					}
				},
				focus: () => {
					activeBlockRef.current?.el?.focus();
				},
			}),
			[getActiveTarget, updateProseBlock],
		);

		const proseTextareaSx = {
			width: '100%',
			maxWidth: '100%',
			border: 'none',
			bgcolor: 'transparent',
			backgroundColor: 'transparent',
			boxShadow: 'none',
			px: 0,
			'--Textarea-focusedThickness': '0',
			fontSize: { xs: '1rem', md: '1.0625rem' },
			lineHeight: 1.7,
			color: 'var(--krona-text)',
			fontFamily: 'inherit',
			'&::before': { display: 'none' },
			'&::after': { display: 'none' },
			'& textarea': {
				color: 'var(--krona-text)',
				bgcolor: 'transparent',
				backgroundColor: 'transparent',
				overflowWrap: 'break-word',
				wordBreak: 'break-word',
				whiteSpace: 'pre-wrap',
			},
			'& textarea::placeholder': {
				color: 'var(--krona-text-muted)',
			},
		} as const;

		const registerActive = (blockIndex: number, el: HTMLTextAreaElement | null) => {
			if (el) {
				activeBlockRef.current = { index: blockIndex, el };
				resizeNoteTextarea(el);
			}
		};

		React.useLayoutEffect(() => {
			const root = containerRef.current;
			if (!root) return;
			root.querySelectorAll('textarea').forEach((el) => {
				resizeNoteTextarea(el as HTMLTextAreaElement);
			});
		}, [blocks]);

		return (
			<Box
				ref={containerRef}
				sx={{
					display: 'flex',
					flexDirection: 'column',
					flexShrink: 0,
					minHeight: 0,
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

					const isLastProse = !blocks.slice(index + 1).some((b) => b.type === 'prose');
					const isOnlyProse = blocks.length === 1;

					return (
						<Textarea
							key={`prose-${index}`}
							className="krona-note-prose"
							slotProps={{
								textarea: {
									ref: (el: HTMLTextAreaElement | null) => registerActive(index, el),
									onFocus: (event: React.FocusEvent<HTMLTextAreaElement>) => {
										registerActive(index, event.currentTarget);
									},
									onInput: (event: React.FormEvent<HTMLTextAreaElement>) => {
										resizeNoteTextarea(event.currentTarget);
									},
								},
							}}
							placeholder={isOnlyProse ? 'Start writing…' : undefined}
							value={block.text}
							onChange={(e) => {
								updateProseBlock(index, e.target.value);
								resizeNoteTextarea(e.target);
							}}
							onKeyDown={(e) => e.stopPropagation()}
							minRows={isOnlyProse ? 12 : 3}
							sx={{
								...proseTextareaSx,
								flexShrink: 0,
								mb: isLastProse ? 0 : 2,
								'& textarea': {
									...proseTextareaSx['& textarea'],
									minHeight: isOnlyProse ? { xs: 240, md: 320 } : 72,
									overflow: 'hidden',
								},
							}}
						/>
					);
				})}
			</Box>
		);
	},
);

export default NoteContentEditor;
