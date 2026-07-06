import type { Editor, Range } from '@tiptap/core';
import { getNoteMarkdownSelection, tiptapEditorToNoteMarkdown } from '@/lib/noteTiptap';

export type NoteSlashCommandCategoryId = 'text' | 'style' | 'insert';

export type NoteSlashCommandItem = {
	id: string;
	title: string;
	description: string;
	hint?: string;
	category: NoteSlashCommandCategoryId;
	searchTerms: string[];
	command: (props: { editor: Editor; range: Range }) => void;
};

export type NoteSlashMenuRow =
	| { type: 'category'; label: string; categoryId: NoteSlashCommandCategoryId }
	| { type: 'item'; item: NoteSlashCommandItem; index: number };

export type NoteSlashCommandActions = {
	onInsertTable?: (prose: string, cursor: number) => void;
	onInsertTodoList?: () => void;
};

const CATEGORY_ORDER: NoteSlashCommandCategoryId[] = ['text', 'style', 'insert'];

const CATEGORY_LABELS: Record<NoteSlashCommandCategoryId, string> = {
	text: 'Text',
	style: 'Style',
	insert: 'Insert',
};

function runSlashCommand(
	editor: Editor,
	range: Range,
	run: (chain: ReturnType<Editor['chain']>) => ReturnType<Editor['chain']>,
) {
	run(editor.chain().focus().deleteRange(range)).run();
}

export function createNoteSlashCommands(
	actions?: NoteSlashCommandActions,
): NoteSlashCommandItem[] {
	return [
		{
			id: 'header',
			category: 'text',
			title: 'Header',
			description: 'Large section title',
			hint: '#',
			searchTerms: ['h1', 'header', 'heading', 'title'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.setHeading({ level: 1 }));
			},
		},
		{
			id: 'subheader1',
			category: 'text',
			title: 'Subheader 1',
			description: 'Medium section title',
			hint: '##',
			searchTerms: ['h2', 'subheader', 'section'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.setHeading({ level: 2 }));
			},
		},
		{
			id: 'subheader2',
			category: 'text',
			title: 'Subheader 2',
			description: 'Small section title',
			hint: '###',
			searchTerms: ['h3', 'subsection'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.setHeading({ level: 3 }));
			},
		},
		{
			id: 'body',
			category: 'text',
			title: 'Body',
			description: 'Plain paragraph text',
			hint: 'Text',
			searchTerms: ['body', 'paragraph', 'plain', 'text', 'p'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.setParagraph());
			},
		},
		{
			id: 'bullet-list',
			category: 'text',
			title: 'Bullet list',
			description: 'Create a bulleted list',
			hint: '-',
			searchTerms: ['bullet', 'list', 'ul', 'unordered'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.toggleBulletList());
			},
		},
		{
			id: 'bold',
			category: 'style',
			title: 'Bold',
			description: 'Strong emphasis',
			hint: '**',
			searchTerms: ['bold', 'strong', 'b'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.toggleBold());
			},
		},
		{
			id: 'italic',
			category: 'style',
			title: 'Italic',
			description: 'Emphasized text',
			hint: '*',
			searchTerms: ['italic', 'emphasis', 'i'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.toggleItalic());
			},
		},
		{
			id: 'strikethrough',
			category: 'style',
			title: 'Strikethrough',
			description: 'Cross out text',
			hint: '~~',
			searchTerms: ['strike', 'strikethrough', 'cross'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.toggleStrike());
			},
		},
		{
			id: 'table',
			category: 'insert',
			title: 'Table',
			description: 'Insert a 2×2 table',
			hint: 'Grid',
			searchTerms: ['table', 'grid', 'columns', 'rows'],
			command: ({ editor, range }) => {
				editor.chain().focus().deleteRange(range).run();
				const cursor = getNoteMarkdownSelection(editor).start;
				const prose = tiptapEditorToNoteMarkdown(editor);
				actions?.onInsertTable?.(prose, cursor);
			},
		},
		{
			id: 'todo-list',
			category: 'insert',
			title: 'To-do list',
			description: 'Add a checkable to-do list',
			hint: 'Tasks',
			searchTerms: ['todo', 'to-do', 'to do', 'checklist', 'tasks', 'checkbox'],
			command: ({ editor, range }) => {
				editor.chain().focus().deleteRange(range).run();
				actions?.onInsertTodoList?.();
			},
		},
		{
			id: 'divider',
			category: 'insert',
			title: 'Divider',
			description: 'Visual section break',
			hint: '---',
			searchTerms: ['divider', 'separator', 'hr', 'line', 'rule'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) =>
					chain.insertContent({ type: 'horizontalRule' }),
				);
			},
		},
		{
			id: 'numbered-list',
			category: 'insert',
			title: 'Numbered list',
			description: 'Create an ordered list',
			hint: '1.',
			searchTerms: ['numbered', 'ordered', 'ol', 'list'],
			command: ({ editor, range }) => {
				runSlashCommand(editor, range, (chain) => chain.toggleOrderedList());
			},
		},
	];
}

function itemMatchesQuery(item: NoteSlashCommandItem, query: string): boolean {
	if (item.title.toLowerCase().includes(query)) return true;
	if (item.description.toLowerCase().includes(query)) return true;
	if (item.hint?.toLowerCase().includes(query)) return true;
	return item.searchTerms.some((term) => term.toLowerCase().includes(query));
}

export function filterNoteSlashCommands(
	commands: NoteSlashCommandItem[],
	query: string,
): NoteSlashCommandItem[] {
	const normalized = query.toLowerCase().trim();
	if (!normalized) return commands;
	return commands.filter((item) => itemMatchesQuery(item, normalized));
}

export function buildNoteSlashMenuRows(items: NoteSlashCommandItem[]): NoteSlashMenuRow[] {
	const rows: NoteSlashMenuRow[] = [];
	let selectableIndex = 0;

	for (const categoryId of CATEGORY_ORDER) {
		const visibleItems = items.filter((item) => item.category === categoryId);
		if (visibleItems.length === 0) continue;

		rows.push({
			type: 'category',
			label: CATEGORY_LABELS[categoryId],
			categoryId,
		});

		for (const item of visibleItems) {
			rows.push({ type: 'item', item, index: selectableIndex });
			selectableIndex += 1;
		}
	}

	return rows;
}

export function getSelectableSlashMenuRows(
	rows: NoteSlashMenuRow[],
): Extract<NoteSlashMenuRow, { type: 'item' }>[] {
	return rows.filter((row): row is Extract<NoteSlashMenuRow, { type: 'item' }> => row.type === 'item');
}
