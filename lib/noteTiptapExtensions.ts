import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import {
	createNoteSlashSuggestionExtension,
	type NoteSlashCommandActions,
} from '@/lib/noteSlashSuggestion';

export type NoteTiptapExtensionOptions = {
	placeholder: string;
	slashActions?: NoteSlashCommandActions;
};

export function createNoteTiptapExtensions({
	placeholder,
	slashActions,
}: NoteTiptapExtensionOptions) {
	return [
		StarterKit.configure({
			heading: { levels: [1, 2, 3] },
			blockquote: false,
			code: false,
			codeBlock: false,
			horizontalRule: {},
			bulletList: {
				keepMarks: true,
				keepAttributes: false,
			},
			orderedList: {
				keepMarks: true,
				keepAttributes: false,
			},
		}),
		Placeholder.configure({
			placeholder,
			emptyEditorClass: 'is-editor-empty',
		}),
		createNoteSlashSuggestionExtension(slashActions),
	];
}
