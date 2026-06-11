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

type SelectionSnapshot = { start: number; end: number };

function resizeNoteTextarea(textarea: HTMLTextAreaElement) {
	textarea.style.height = 'auto';
	textarea.style.height = `${textarea.scrollHeight}px`;
}

function captureSelection(el: HTMLTextAreaElement): SelectionSnapshot {
	return { start: el.selectionStart, end: el.selectionEnd };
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

const proseTextareaSx = {
	width: '100%',
	maxWidth: '100%',
	border: 'none',
	bgcolor: 'transparent',
	backgroundColor: 'transparent',
	boxShadow: 'none',
	px: 0,
	'--Textarea-focusedThickness': '0',
	fontSize: 'var(--krona-note-editor-font-size)',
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
		opacity: 1,
		transition: 'opacity 0.15s ease',
	},
	'& textarea:focus::placeholder, & textarea:not(:placeholder-shown)::placeholder': {
		opacity: 0,
	},
} as const;

const NoteContentEditor = React.forwardRef<NoteContentEditorHandle, NoteContentEditorProps>(
	function NoteContentEditor({ prose, onProseChange }, ref) {
		const containerRef = React.useRef<HTMLDivElement | null>(null);
		const lastEmittedRef = React.useRef(prose);
		const [localProse, setLocalProse] = React.useState(prose);
		const localProseRef = React.useRef(prose);
		localProseRef.current = localProse;
		const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
		const selectionRef = React.useRef<SelectionSnapshot>({ start: 0, end: 0 });
		const activeBlockRef = React.useRef<{ index: number; el: HTMLTextAreaElement } | null>(
			null,
		);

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

		const trackSelection = React.useCallback((el: HTMLTextAreaElement) => {
			selectionRef.current = captureSelection(el);
		}, []);

		const resolveTextarea = React.useCallback((): HTMLTextAreaElement | null => {
			if (textareaRef.current?.isConnected) return textareaRef.current;
			const fromDom = containerRef.current?.querySelector(
				'textarea',
			) as HTMLTextAreaElement | null;
			if (fromDom) textareaRef.current = fromDom;
			return fromDom;
		}, []);

		const restoreSelection = React.useCallback(
			(start: number, end: number) => {
				const apply = () => {
					const ta = resolveTextarea();
					if (!ta) return;
					ta.focus();
					ta.selectionStart = start;
					ta.selectionEnd = end;
					trackSelection(ta);
					resizeNoteTextarea(ta);
				};
				requestAnimationFrame(() => {
					apply();
					requestAnimationFrame(apply);
				});
			},
			[resolveTextarea, trackSelection],
		);

		const registerActive = (blockIndex: number, el: HTMLTextAreaElement | null) => {
			if (el) {
				activeBlockRef.current = { index: blockIndex, el };
				textareaRef.current = el;
				trackSelection(el);
				resizeNoteTextarea(el);
			}
		};

		const getActiveTarget = React.useCallback(() => {
			if (activeBlockRef.current) return activeBlockRef.current;
			if (textareaRef.current) {
				const firstProseIndex = blocks.findIndex((block) => block.type === 'prose');
				if (firstProseIndex >= 0) {
					return { index: firstProseIndex, el: textareaRef.current };
				}
			}
			const firstProseIndex = blocks.findIndex((block) => block.type === 'prose');
			if (firstProseIndex < 0) return null;
			return { index: firstProseIndex, el: null as HTMLTextAreaElement | null };
		}, [blocks]);

		const applyFormatToText = React.useCallback(
			(text: string, start: number, end: number, format: NoteTextFormat) => {
				const result = applyNoteTextFormat(text, start, end, format);
				selectionRef.current = {
					start: result.selectionStart,
					end: result.selectionEnd,
				};
				return result;
			},
			[],
		);

		React.useImperativeHandle(
			ref,
			() => ({
				applyFormat: (format: NoteTextFormat) => {
					const el = resolveTextarea();

					if (!hasTables) {
						const text = el?.value ?? localProseRef.current;
						const start = el?.selectionStart ?? selectionRef.current.start;
						const end = el?.selectionEnd ?? selectionRef.current.end;
						const result = applyFormatToText(text, start, end, format);
						commitProse(result.text);
						restoreSelection(result.selectionStart, result.selectionEnd);
						return;
					}

					const target = getActiveTarget();
					if (!target) return;
					const { index, el: blockEl } = target;
					const block = blocks[index];
					if (block?.type !== 'prose') return;

					const text = blockEl?.value ?? block.text;
					const start = blockEl?.selectionStart ?? selectionRef.current.start;
					const end = blockEl?.selectionEnd ?? selectionRef.current.end;
					const result = applyFormatToText(text, start, end, format);
					updateProseBlock(index, result.text);
					restoreSelection(result.selectionStart, result.selectionEnd);
				},
				insertAtCursor: (prefix: string) => {
					const el = resolveTextarea();

					if (!hasTables) {
						let next: string;
						let cursor = localProseRef.current.length;
						if (el) {
							next = insertPrefixAtCursor(el, prefix);
							cursor = el.selectionStart;
						} else {
							next = localProseRef.current
								? `${localProseRef.current}\n${prefix}`
								: prefix;
							cursor = next.length;
						}
						commitProse(next);
						restoreSelection(cursor, cursor);
						return;
					}

					const target = getActiveTarget();
					if (!target) return;
					const { index, el: blockEl } = target;
					const block = blocks[index];
					if (block?.type !== 'prose') return;

					let next: string;
					let cursor = block.text.length;
					if (blockEl) {
						next = insertPrefixAtCursor(blockEl, prefix);
						cursor = blockEl.selectionStart;
					} else {
						next = block.text ? `${block.text}\n${prefix}` : prefix;
						cursor = next.length;
					}
					updateProseBlock(index, next);
					restoreSelection(cursor, cursor);
				},
				focus: () => {
					textareaRef.current?.focus();
					activeBlockRef.current?.el?.focus();
				},
			}),
			[
				applyFormatToText,
				blocks,
				commitProse,
				getActiveTarget,
				hasTables,
				resolveTextarea,
				restoreSelection,
				updateProseBlock,
			],
		);

		const textareaSlotProps = (blockIndex: number | null) => ({
			textarea: {
				ref: (el: HTMLTextAreaElement | null) => {
					if (blockIndex === null) {
						textareaRef.current = el;
					} else {
						registerActive(blockIndex, el);
					}
					if (el) resizeNoteTextarea(el);
				},
				onFocus: (event: React.FocusEvent<HTMLTextAreaElement>) => {
					if (blockIndex !== null) registerActive(blockIndex, event.currentTarget);
					else textareaRef.current = event.currentTarget;
					trackSelection(event.currentTarget);
				},
				onSelect: (event: React.SyntheticEvent<HTMLTextAreaElement>) => {
					trackSelection(event.currentTarget);
				},
				onKeyUp: (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
					trackSelection(event.currentTarget);
				},
				onMouseUp: (event: React.MouseEvent<HTMLTextAreaElement>) => {
					trackSelection(event.currentTarget);
				},
				onInput: (event: React.FormEvent<HTMLTextAreaElement>) => {
					resizeNoteTextarea(event.currentTarget);
				},
				onBlur: (event: React.FocusEvent<HTMLTextAreaElement>) => {
					trackSelection(event.currentTarget);
				},
			},
		});

		React.useLayoutEffect(() => {
			const root = containerRef.current;
			if (!root) return;
			root.querySelectorAll('textarea').forEach((el) => {
				resizeNoteTextarea(el as HTMLTextAreaElement);
			});
		}, [blocks, localProse]);

		if (!hasTables) {
			return (
				<Box ref={containerRef} sx={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
					<Textarea
						className="krona-note-prose"
						placeholder="Start writing…"
						value={localProse}
						onChange={(e) => {
							trackSelection(e.target);
							commitProse(e.target.value);
							resizeNoteTextarea(e.target);
						}}
						onKeyDown={(e) => {
							e.stopPropagation();
							trackSelection(e.currentTarget);
						}}
						minRows={12}
						slotProps={textareaSlotProps(null)}
						sx={{
							...proseTextareaSx,
							flexShrink: 0,
							'& textarea': {
								...proseTextareaSx['& textarea'],
								minHeight: { xs: 240, md: 320 },
								overflow: 'hidden',
							},
						}}
					/>
				</Box>
			);
		}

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

					return (
						<Textarea
							key={`prose-${index}`}
							className="krona-note-prose"
							slotProps={textareaSlotProps(index)}
							value={block.text}
							onChange={(e) => {
								trackSelection(e.target);
								updateProseBlock(index, e.target.value);
								resizeNoteTextarea(e.target);
							}}
							onKeyDown={(e) => {
								e.stopPropagation();
								trackSelection(e.currentTarget);
							}}
							minRows={3}
							sx={{
								...proseTextareaSx,
								flexShrink: 0,
								mb: isLastProse ? 0 : 2,
								'& textarea': {
									...proseTextareaSx['& textarea'],
									minHeight: 72,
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
