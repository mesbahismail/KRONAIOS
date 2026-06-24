import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	createNoteSlashSuggestionExtension,
	type NoteSlashCommandActionsRef,
} from '@/lib/noteSlashSuggestion';

export type NoteTiptapExtensionOptions = {
	placeholder?: string;
	slashActionsRef: NoteSlashCommandActionsRef;
};

const slashLinePlaceholder = kronaPlaceholders.notes.prose;

export function createNoteTiptapExtensions({
	placeholder = slashLinePlaceholder,
	slashActionsRef,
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
			placeholder: ({ node }) => {
				if (node.type.name === 'heading') {
					return placeholder;
				}
				return slashLinePlaceholder;
			},
			emptyEditorClass: 'is-editor-empty',
			emptyNodeClass: 'is-empty',
			showOnlyCurrent: true,
			showOnlyWhenEditable: true,
		}),
		createNoteSlashSuggestionExtension(slashActionsRef),
	];
}
