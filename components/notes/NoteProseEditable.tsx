'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import { EditorContent, useEditor } from '@tiptap/react';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import type { NoteTextFormat } from '@/lib/noteFormatting';
import { createNoteTiptapExtensions } from '@/lib/noteTiptapExtensions';
import type { NoteSlashCommandActionsRef } from '@/lib/noteSlashSuggestion';
import { insertTableAtProseCursor } from '@/lib/noteTables';
import {
	getNoteMarkdownSelection,
	noteMarkdownToTiptapHtml,
	sanitizeProseOnPersist,
	collapseExcessiveBlankLines,
	tiptapEditorToNoteMarkdown,
	getExactSelectedBulletList,
	convertBulletListToParagraphs,
} from '@/lib/noteTiptap';
import NoteAiRefineChip from '@/components/notes/NoteAiRefineChip';

export type NoteProseEditableHandle = {
	applyFormat: (format: NoteTextFormat) => void;
	insertAtCursor: (prefix: string) => void;
	insertTable: (columns?: number, dataRows?: number) => void;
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
	compact?: boolean;
	fillHeight?: boolean;
	onFocusCapture?: () => void;
	onInsertTodoList?: () => void;
};

function trimTrailingNewlines(text: string): string {
	return text.replace(/\n+$/, '');
}

function markdownEquivalent(a: string, b: string): boolean {
	return a === b || trimTrailingNewlines(a) === trimTrailingNewlines(b);
}

const NoteProseEditable = React.forwardRef<NoteProseEditableHandle, NoteProseEditableProps>(
	function NoteProseEditable(
		{ value, onChange, placeholder = kronaPlaceholders.notes.prose, minHeight = 240, compact = false, fillHeight = false, onFocusCapture, onInsertTodoList },
		ref,
	) {
		const lastEmittedRef = React.useRef(value);
		const selectionRef = React.useRef({ start: 0, end: 0 });
		const onChangeRef = React.useRef(onChange);
		const onFocusCaptureRef = React.useRef(onFocusCapture);
		const onInsertTodoListRef = React.useRef(onInsertTodoList);
		const slashActionsRef = React.useMemo<NoteSlashCommandActionsRef>(
			() => ({ current: undefined }),
			[],
		);
		const valueRef = React.useRef(value);
		valueRef.current = value;
		onChangeRef.current = onChange;
		onFocusCaptureRef.current = onFocusCapture;
		onInsertTodoListRef.current = onInsertTodoList;
		slashActionsRef.current = {
			onInsertTable: (prose: string, cursor: number) => {
				const next = insertTableAtProseCursor(prose, cursor, 2, 2);
				lastEmittedRef.current = next;
				onChangeRef.current(next);
			},
			onInsertTodoList: () => {
				onInsertTodoListRef.current?.();
			},
		};

		const extensions = React.useMemo(
			() =>
				createNoteTiptapExtensions({
					placeholder,
					slashActionsRef,
				}),
			[placeholder],
		);

		const emitMarkdown = React.useCallback(
			(
				currentEditor: NonNullable<ReturnType<typeof useEditor>>,
				mode: 'live' | 'persist' = 'live',
			) => {
				const raw = tiptapEditorToNoteMarkdown(currentEditor);
				const next =
					mode === 'persist'
						? sanitizeProseOnPersist(raw)
						: collapseExcessiveBlankLines(raw);
				if (markdownEquivalent(next, lastEmittedRef.current)) {
					selectionRef.current = getNoteMarkdownSelection(currentEditor);
					return;
				}
				lastEmittedRef.current = next;
				selectionRef.current = getNoteMarkdownSelection(currentEditor);
				onChangeRef.current(next);
			},
			[],
		);

		const editor = useEditor(
			{
				extensions,
				content: noteMarkdownToTiptapHtml(valueRef.current),
				immediatelyRender: false,
				shouldRerenderOnTransaction: false,
				autofocus: false,
				editorProps: {
					attributes: {
						class: 'krona-note-tiptap-surface',
						spellcheck: 'true',
					},
					handleKeyDown: (_view, event) => {
						event.stopPropagation();
						return false;
					},
				},
				onUpdate: ({ editor: currentEditor }) => {
					emitMarkdown(currentEditor, 'live');
				},
				onSelectionUpdate: ({ editor: currentEditor }) => {
					selectionRef.current = getNoteMarkdownSelection(currentEditor);
				},
				onFocus: () => {
					onFocusCaptureRef.current?.();
				},
				onBlur: ({ editor: currentEditor }) => {
					emitMarkdown(currentEditor, 'persist');
				},
			},
			[extensions],
		);

		React.useEffect(() => {
			if (!editor) return;
			if (editor.isFocused) return;
			if (markdownEquivalent(value, lastEmittedRef.current)) return;

			const current = tiptapEditorToNoteMarkdown(editor);
			if (markdownEquivalent(current, value)) {
				lastEmittedRef.current = value;
				return;
			}

			lastEmittedRef.current = value;
			editor.commands.setContent(noteMarkdownToTiptapHtml(value), { emitUpdate: false });
			selectionRef.current = getNoteMarkdownSelection(editor);
		}, [editor, value]);

		React.useImperativeHandle(
			ref,
			() => ({
				applyFormat: (format: NoteTextFormat) => {
					if (!editor) return;
					const chain = editor.chain().focus();
					switch (format) {
						case 'header':
							chain.toggleHeading({ level: 1 }).run();
							break;
						case 'subheader1':
							chain.toggleHeading({ level: 2 }).run();
							break;
						case 'subheader2':
							chain.toggleHeading({ level: 3 }).run();
							break;
						case 'body':
							chain.setParagraph().run();
							break;
						case 'bulletList': {
							const exactList = getExactSelectedBulletList(editor);
							if (exactList) {
								convertBulletListToParagraphs(
									editor,
									exactList.pos,
									exactList.node,
								);
								break;
							}
							if (editor.can().toggleBulletList()) {
								chain.toggleBulletList().run();
							} else {
								chain
									.insertContent({
										type: 'bulletList',
										content: [
											{
												type: 'listItem',
												content: [{ type: 'paragraph' }],
											},
										],
									})
									.run();
							}
							break;
						}
						case 'numberedList': {
							if (editor.can().toggleOrderedList()) {
								chain.toggleOrderedList().run();
							} else {
								chain
									.insertContent({
										type: 'orderedList',
										content: [
											{
												type: 'listItem',
												content: [{ type: 'paragraph' }],
											},
										],
									})
									.run();
							}
							break;
						}
						case 'bold':
							chain.toggleBold().run();
							break;
						case 'italic':
							chain.toggleItalic().run();
							break;
						case 'strikethrough':
							chain.toggleStrike().run();
							break;
					}
				},
				insertAtCursor: (prefix: string) => {
					if (!editor) return;
					editor.chain().focus().insertContent(prefix).run();
				},
				insertTable: (columns = 2, dataRows = 2) => {
					if (!editor) return;
					editor.commands.focus();
					const prose = tiptapEditorToNoteMarkdown(editor);
					const cursor = getNoteMarkdownSelection(editor).start;
					const next = insertTableAtProseCursor(prose, cursor, columns, dataRows);
					lastEmittedRef.current = next;
					onChangeRef.current(next);
				},
				saveSelection: () => {
					if (!editor) return;
					selectionRef.current = getNoteMarkdownSelection(editor);
				},
				getSelection: () => selectionRef.current,
				convertSelectionToBulletList: () => {
					if (!editor) return;
					const exactList = getExactSelectedBulletList(editor);
					if (exactList) {
						convertBulletListToParagraphs(
							editor,
							exactList.pos,
							exactList.node,
						);
						return;
					}
					const chain = editor.chain().focus();
					if (editor.can().toggleBulletList()) {
						chain.toggleBulletList().run();
						return;
					}
					chain
						.insertContent({
							type: 'bulletList',
							content: [
								{
									type: 'listItem',
									content: [{ type: 'paragraph' }],
								},
							],
						})
						.run();
				},
				focus: () => {
					editor?.commands.focus();
				},
			}),
			[editor],
		);

		return (
			<Box
				className={
					compact
						? 'krona-note-prose-editable krona-note-prose-compact'
						: 'krona-note-prose-editable'
				}
				data-empty={!value ? 'true' : undefined}
				onKeyDown={(event) => event.stopPropagation()}
				sx={{
					width: '100%',
					flex: fillHeight ? 1 : undefined,
					minHeight: fillHeight ? 0 : compact ? 0 : minHeight,
					outline: 'none',
					fontFamily: 'inherit',
					fontSize: 'var(--krona-note-editor-font-size)',
					lineHeight: 1.7,
					color: 'var(--krona-text)',
					wordBreak: 'break-word',
					flexShrink: fillHeight ? undefined : 0,
					'& .krona-note-tiptap-surface': {
						outline: 'none',
						minHeight: fillHeight ? '100%' : compact ? 0 : 'inherit',
					},
				}}
			>
				<EditorContent editor={editor} />
				<NoteAiRefineChip editor={editor} />
			</Box>
		);
	},
);

export default NoteProseEditable;
