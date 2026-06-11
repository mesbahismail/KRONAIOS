'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import type { NoteTextFormat } from '@/lib/noteFormatting';
import {
	applyFormatToNoteEditor,
	captureNoteEditorSelection,
	insertNoteBlockAfter,
	normalizeNoteEditorDom,
	noteHtmlToMarkdown,
	noteMarkdownToHtml,
	restoreNoteEditorSelection,
} from '@/lib/noteProseRichText';

export type NoteProseEditableHandle = {
	applyFormat: (format: NoteTextFormat) => void;
	insertAtCursor: (prefix: string) => void;
	saveSelection: () => void;
	focus: () => void;
};

type NoteProseEditableProps = {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	minHeight?: number | { xs?: number; md?: number };
	onFocusCapture?: () => void;
};

function getActiveBlock(root: HTMLElement | null): HTMLElement | null {
	const sel = window.getSelection();
	if (!sel || sel.rangeCount === 0 || !root) return null;
	const node = sel.anchorNode;
	if (!node || !root.contains(node)) return null;
	return (node instanceof HTMLElement ? node : node.parentElement)?.closest(
		'.krona-note-block',
	) as HTMLElement | null;
}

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

		const syncDomFromMarkdown = React.useCallback((markdown: string) => {
			const root = rootRef.current;
			if (!root) return;
			root.innerHTML = noteMarkdownToHtml(markdown);
			normalizeNoteEditorDom(root);
		}, []);

		React.useEffect(() => {
			if (value === lastEmittedRef.current) return;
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
			const root = rootRef.current;
			if (!root) return;
			const markdown = noteHtmlToMarkdown(root) || lastEmittedRef.current;
			selectionRef.current = captureNoteEditorSelection(root, markdown);
		}, []);

		const emitMarkdown = React.useCallback(() => {
			const root = rootRef.current;
			if (!root) return;
			normalizeNoteEditorDom(root);
			const next = noteHtmlToMarkdown(root);
			lastEmittedRef.current = next;
			onChange(next);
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

		const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
			event.stopPropagation();
			const root = rootRef.current;
			if (!root) return;

			if (event.key === 'Enter' && !event.shiftKey) {
				event.preventDefault();
				const block = getActiveBlock(root);
				if (block) {
					insertNoteBlockAfter(root, block);
				}
				emitMarkdown();
				trackSelection();
				return;
			}

			if (event.key === 'Backspace') {
				const block = getActiveBlock(root);
				if (!block) return;
				const text = block.textContent ?? '';
				const sel = window.getSelection();
				if (!sel || sel.rangeCount === 0) return;
				const atStart =
					sel.anchorOffset === 0 &&
					sel.focusOffset === 0 &&
					sel.anchorNode &&
					block.contains(sel.anchorNode);
				if (atStart && text.length === 0) {
					const prev = block.previousElementSibling as HTMLElement | null;
					if (prev?.classList.contains('krona-note-block')) {
						event.preventDefault();
						prev.append(document.createElement('br'));
						block.remove();
						emitMarkdown();
						const range = document.createRange();
						range.selectNodeContents(prev);
						range.collapse(false);
						sel.removeAllRanges();
						sel.addRange(range);
						trackSelection();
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
				onBlur={trackSelection}
				onFocusCapture={onFocusCapture}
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
