import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { ReactRenderer } from '@tiptap/react';
import Suggestion, {
	type SuggestionKeyDownProps,
	type SuggestionOptions,
	type SuggestionProps,
} from '@tiptap/suggestion';
import tippy, { type Instance as TippyInstance } from 'tippy.js';
import NoteSlashMenu, {
	type NoteSlashMenuHandle,
} from '@/components/notes/NoteSlashMenu';
import {
	createNoteSlashCommands,
	filterNoteSlashCommands,
	type NoteSlashCommandActions,
	type NoteSlashCommandItem,
} from '@/lib/noteSlashCommands';

const slashPluginKey = new PluginKey('noteSlashCommand');

function getClientRect(
	clientRect?: (() => DOMRect | null) | null,
): DOMRect {
	return clientRect?.() ?? new DOMRect(0, 0, 0, 0);
}

function getSlashPopupContainer(editor: SuggestionProps<NoteSlashCommandItem>['editor']) {
	return (
		editor.view.dom.closest('.krona-main-content') ??
		editor.view.dom.closest('.krona-note-prose-editable') ??
		document.body
	);
}

function createSlashSuggestionRenderer() {
	let component: ReactRenderer<NoteSlashMenuHandle> | null = null;
	let popup: TippyInstance | null = null;

	return {
		onStart(props: SuggestionProps<NoteSlashCommandItem>) {
			component = new ReactRenderer(NoteSlashMenu, {
				props,
				editor: props.editor,
			});

			popup = tippy(document.body, {
				getReferenceClientRect: () => getClientRect(props.clientRect),
				appendTo: () => getSlashPopupContainer(props.editor),
				content: component.element,
				showOnCreate: true,
				interactive: true,
				trigger: 'manual',
				placement: 'bottom-start',
				theme: 'krona-note-slash',
				arrow: false,
				offset: [0, 8],
				maxWidth: 'none',
				zIndex: 12000,
			});
		},
		onUpdate(props: SuggestionProps<NoteSlashCommandItem>) {
			component?.updateProps(props);
			popup?.setProps({
				getReferenceClientRect: () => getClientRect(props.clientRect),
			});
		},
		onKeyDown(props: SuggestionKeyDownProps) {
			if (props.event.key === 'Escape') {
				popup?.hide();
				return true;
			}
			return component?.ref?.onKeyDown(props) ?? false;
		},
		onExit() {
			popup?.destroy();
			popup = null;
			component?.destroy();
			component = null;
		},
	};
}

function createSlashSuggestionOptions(
	slashActions?: NoteSlashCommandActions,
): Omit<SuggestionOptions<NoteSlashCommandItem>, 'editor'> {
	const commands = createNoteSlashCommands(slashActions);

	return {
		pluginKey: slashPluginKey,
		char: '/',
		startOfLine: true,
		allowedPrefixes: null,
		command: ({ editor, range, props }) => {
			props.command({ editor, range });
		},
		items: ({ query }) => filterNoteSlashCommands(commands, query),
		render: createSlashSuggestionRenderer,
	};
}

export type { NoteSlashCommandActions };

export function createNoteSlashSuggestionExtension(
	slashActions?: NoteSlashCommandActions,
) {
	return Extension.create({
		name: 'noteSlashCommand',

		addOptions() {
			return {
				slashActions,
			};
		},

		addProseMirrorPlugins() {
			return [
				Suggestion({
					editor: this.editor,
					...createSlashSuggestionOptions(this.options.slashActions),
				}),
			];
		},
	});
}

export const NoteSlashCommandExtension = createNoteSlashSuggestionExtension();
