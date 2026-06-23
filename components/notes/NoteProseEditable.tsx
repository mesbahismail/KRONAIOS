'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import type { NoteTextFormat } from '@/lib/noteFormatting';
import {
	applyFormatToNoteEditor,
	captureNoteEditorSelection,
	continueBulletListOnEnter,
	convertProseSelectionToBulletList,
	deleteNoteMarkdownRange,
	handleBulletListOnBackspace,
	insertNoteSoftBreakAtCursor,
	mergeNoteMarkdownAfterCursor,
	mergeNoteMarkdownBeforeCursor,
	normalizeNoteEditorDom,
	noteHtmlToMarkdown,
	noteMarkdownToHtml,
	restoreNoteEditorSelection,
	splitNoteMarkdownAtCursor,
} from '@/lib/noteProseRichText';

export type NoteProseEditableHandle = {
	applyFormat: (format: NoteTextFormat) => void;
	insertAtCursor: (prefix: string) => void;
	saveSelection: () => void;
	getSelection: () => { start: number; end: number };
	convertSelectionToBulletList: () => void;
	focus: () => void;
};

type NoteProseEditableProps = {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	minHeight?: number | { xs?: number; md?: number };
	onFocusCapture?: () => void;
};

const NoteProseEditable = React.forwardRef<NoteProseEditableHandle, NoteProseEditableProps>(
	function NoteProseEditable(
		{ value, onChange, placeholder = kronaPlaceholders.notes.prose, minHeight = 240, onFocusCapture },
		ref,
	) {
		const rootRef = React.useRef<HTMLDivElement | null>(null);
		const lastEmittedRef = React.useRef(value);
		const selectionRef = React.useRef<{ start: number; end: number }>({ start: 0, end: 0 });
		const pendingSelectionRef = React.useRef<{ start: number; end: number } | null>(null);
		const isComposingRef = React.useRef(false);
		const isFocusedRef = React.useRef(false);

		const readMarkdownFromDom = React.useCallback(() => {
			const root = rootRef.current;
			if (!root) return lastEmittedRef.current;
			return noteHtmlToMarkdown(root);
		}, []);

		const readSelection = React.useCallback(() => {
			const root = rootRef.current;
			if (!root) return { start: 0, end: 0 };
			const markdown = readMarkdownFromDom();
			return captureNoteEditorSelection(root, markdown);
		}, [readMarkdownFromDom]);

		const syncDomFromMarkdown = React.useCallback((markdown: string) => {
			const root = rootRef.current;
			if (!root) return;
			root.innerHTML = noteMarkdownToHtml(markdown);
			normalizeNoteEditorDom(root);
		}, []);

		React.useEffect(() => {
			if (value === lastEmittedRef.current) return;
			const root = rootRef.current;
			if (root && isFocusedRef.current) {
				const domMarkdown = noteHtmlToMarkdown(root);
				if (domMarkdown === value) {
					lastEmittedRef.current = value;
					return;
				}
				// Ignore trailing-newline-only drift from legacy saves while typing.
				const trimTrail = (text: string) => text.replace(/\n+$/, '');
				if (trimTrail(domMarkdown) === trimTrail(value)) {
					lastEmittedRef.current = value;
					return;
				}
				pendingSelectionRef.current = captureNoteEditorSelection(root, domMarkdown);
			}
			lastEmittedRef.current = value;
			syncDomFromMarkdown(value);
			const pending = pendingSelectionRef.current;
			if (pending && rootRef.current) {
				restoreNoteEditorSelection(
					rootRef.current,
					value,
					pending.start,
					pending.end,
				);
				pendingSelectionRef.current = null;
			}
		}, [syncDomFromMarkdown, value]);

		React.useLayoutEffect(() => {
			const root = rootRef.current;
			if (!root || root.childNodes.length > 0) return;
			syncDomFromMarkdown(value);
		}, [syncDomFromMarkdown, value]);

		const trackSelection = React.useCallback(() => {
			selectionRef.current = readSelection();
		}, [readSelection]);

		const emitMarkdown = React.useCallback(() => {
			const root = rootRef.current;
			if (!root) return;
			const beforeMarkdown = noteHtmlToMarkdown(root);
			const selection = isFocusedRef.current
				? captureNoteEditorSelection(root, beforeMarkdown)
				: null;
			normalizeNoteEditorDom(root);
			const next = noteHtmlToMarkdown(root);
			lastEmittedRef.current = next;
			onChange(next);
			if (selection && isFocusedRef.current) {
				const start = Math.min(selection.start, next.length);
				const end = Math.min(selection.end, next.length);
				restoreNoteEditorSelection(root, next, start, end);
				selectionRef.current = { start, end };
			}
			return next;
		}, [onChange]);

		const commitMarkdown = React.useCallback(
			(
				next: string,
				selection: { start: number; end: number },
			) => {
				const root = rootRef.current;
				if (!root) return;
				syncDomFromMarkdown(next);
				restoreNoteEditorSelection(root, next, selection.start, selection.end);
				selectionRef.current = selection;
				lastEmittedRef.current = next;
				onChange(next);
			},
			[onChange, syncDomFromMarkdown],
		);

		React.useImperativeHandle(
			ref,
			() => ({
				applyFormat: (format: NoteTextFormat) => {
					const root = rootRef.current;
					if (!root) return;
					const current = noteHtmlToMarkdown(root) || lastEmittedRef.current;
					const result = applyFormatToNoteEditor(
						root,
						current,
						format,
						selectionRef.current,
					);
					commitMarkdown(result.markdown, {
						start: result.selectionStart,
						end: result.selectionEnd,
					});
				},
				insertAtCursor: (prefix: string) => {
					const root = rootRef.current;
					if (!root) return;
					const current = noteHtmlToMarkdown(root) || lastEmittedRef.current;
					const { start, end } = selectionRef.current;
					const before = current.slice(0, start);
					const after = current.slice(end);
					const lineStart = before.lastIndexOf('\n') + 1;
					const needsNewline = lineStart > 0 && start > 0;
					const insert = `${needsNewline ? '\n' : ''}${prefix}`;
					const next = before + insert + after;
					const cursor = start + insert.length;
					commitMarkdown(next, { start: cursor, end: cursor });
				},
				saveSelection: trackSelection,
				getSelection: () => selectionRef.current,
				convertSelectionToBulletList: () => {
					const root = rootRef.current;
					if (!root) return;
					const current = noteHtmlToMarkdown(root) || lastEmittedRef.current;
					const { start, end } = selectionRef.current;
					const result = convertProseSelectionToBulletList(current, start, end);
					commitMarkdown(result.markdown, {
						start: result.selectionStart,
						end: result.selectionEnd,
					});
				},
				focus: () => {
					rootRef.current?.focus({ preventScroll: true });
				},
			}),
			[commitMarkdown, onChange, trackSelection],
		);

		const handleInput = () => {
			if (isComposingRef.current) return;
			emitMarkdown();
			trackSelection();
		};

		const applyMarkdownEdit = React.useCallback(
			(
				result: { markdown: string; selectionStart: number; selectionEnd: number },
			) => {
				commitMarkdown(result.markdown, {
					start: result.selectionStart,
					end: result.selectionEnd,
				});
			},
			[commitMarkdown],
		);

		const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
			event.stopPropagation();
			const root = rootRef.current;
			if (!root) return;

			if (isComposingRef.current || event.nativeEvent.isComposing) return;

			if (event.key === 'Enter') {
				event.preventDefault();
				const current = readMarkdownFromDom();
				const { start, end } = readSelection();

				if (event.shiftKey) {
					applyMarkdownEdit(insertNoteSoftBreakAtCursor(current, start, end));
					return;
				}

				const listResult = continueBulletListOnEnter(current, start);
				if (listResult) {
					applyMarkdownEdit(listResult);
					return;
				}

				applyMarkdownEdit(splitNoteMarkdownAtCursor(current, start, end));
				return;
			}

			if (event.key === 'Backspace' || event.key === 'Delete') {
				const current = readMarkdownFromDom();
				const { start, end } = readSelection();

				if (start !== end) {
					event.preventDefault();
					applyMarkdownEdit(deleteNoteMarkdownRange(current, start, end));
					return;
				}

				if (event.key === 'Backspace') {
					const bulletResult = handleBulletListOnBackspace(current, start);
					if (bulletResult) {
						event.preventDefault();
						applyMarkdownEdit(bulletResult);
						return;
					}

					const merged = mergeNoteMarkdownBeforeCursor(current, start);
					if (merged) {
						event.preventDefault();
						applyMarkdownEdit(merged);
						return;
					}
				}

				if (event.key === 'Delete') {
					const merged = mergeNoteMarkdownAfterCursor(current, start);
					if (merged) {
						event.preventDefault();
						applyMarkdownEdit(merged);
						return;
					}
				}
			}
		};

		return (
			<Box
				ref={rootRef}
				contentEditable
				role="textbox"
				aria-multiline
				spellCheck
				data-placeholder={placeholder}
				data-empty={!value ? 'true' : undefined}
				className="krona-note-prose-editable"
				onInput={handleInput}
				onKeyDown={handleKeyDown}
				onKeyUp={trackSelection}
				onMouseUp={trackSelection}
				onSelect={trackSelection}
				onBlur={(e) => {
					isFocusedRef.current = false;
					trackSelection();
				}}
				onFocusCapture={(e) => {
					isFocusedRef.current = true;
					onFocusCapture?.();
				}}
				onCompositionStart={() => {
					isComposingRef.current = true;
				}}
				onCompositionEnd={() => {
					isComposingRef.current = false;
					emitMarkdown();
					trackSelection();
				}}
				suppressContentEditableWarning
				sx={{
					width: '100%',
					minHeight,
					outline: 'none',
					fontFamily: 'inherit',
					fontSize: 'var(--krona-note-editor-font-size)',
					lineHeight: 1.7,
					color: 'var(--krona-text)',
					whiteSpace: 'pre-wrap',
					wordBreak: 'break-word',
					flexShrink: 0,
					'&[data-empty="true"] .krona-note-block:first-of-type::before': {
						content: `"${placeholder.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`,
						color: 'var(--krona-text-muted)',
						pointerEvents: 'none',
					},
				}}
			/>
		);
	},
);

export default NoteProseEditable;
