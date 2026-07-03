import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { ReactRenderer } from '@tiptap/react';
import Suggestion, {
	exitSuggestion,
	type SuggestionKeyDownProps,
	type SuggestionOptions,
	type SuggestionProps,
} from '@tiptap/suggestion';
import NoteSlashMenu, {
	type NoteSlashMenuHandle,
} from '@/components/notes/NoteSlashMenu';
import {
	createNoteSlashCommands,
	filterNoteSlashCommands,
	type NoteSlashCommandActions,
	type NoteSlashCommandItem,
} from '@/lib/noteSlashCommands';

export const slashPluginKey = new PluginKey('noteSlashCommand');

export type NoteSlashCommandActionsRef = {
	current?: NoteSlashCommandActions;
};

function createSlashSuggestionRenderer() {
	let component: ReactRenderer<NoteSlashMenuHandle> | null = null;
	let unmountPopup: (() => void) | null = null;
	let backdropEl: HTMLDivElement | null = null;

	const removeBackdrop = () => {
		backdropEl?.remove();
		backdropEl = null;
	};

	return {
		onStart(props: SuggestionProps<NoteSlashCommandItem>) {
			backdropEl = document.createElement('div');
			backdropEl.className = 'krona-note-slash-backdrop';
			backdropEl.setAttribute('aria-hidden', 'true');
			document.body.appendChild(backdropEl);

			component = new ReactRenderer(NoteSlashMenu, {
				props,
				editor: props.editor,
			});

			const menuRoot = component.element;
			menuRoot.classList.add('krona-note-slash-popup');
			menuRoot.style.zIndex = '12001';

			unmountPopup = props.mount(menuRoot);
		},
		onUpdate(props: SuggestionProps<NoteSlashCommandItem>) {
			component?.updateProps(props);
		},
		onKeyDown(props: SuggestionKeyDownProps) {
			if (props.event.key === 'Escape') {
				exitSuggestion(props.view, slashPluginKey);
				return true;
			}
			return component?.ref?.onKeyDown(props) ?? false;
		},
		onExit() {
			unmountPopup?.();
			unmountPopup = null;
			removeBackdrop();
			component?.destroy();
			component = null;
		},
	};
}

function createSlashSuggestionOptions(
	actionsRef: NoteSlashCommandActionsRef,
): Omit<SuggestionOptions<NoteSlashCommandItem>, 'editor'> {
	const getCommands = () => createNoteSlashCommands(actionsRef.current);

	return {
		pluginKey: slashPluginKey,
		char: '/',
		startOfLine: true,
		allowedPrefixes: null,
		initialItems: getCommands(),
		container: 'body',
		floatingUi: {
			strategy: 'fixed',
		},
		command: ({ editor, range, props }) => {
			props.command({ editor, range });
			exitSuggestion(editor.view, slashPluginKey);
		},
		items: async ({ query }) => filterNoteSlashCommands(getCommands(), query),
		render: createSlashSuggestionRenderer,
	};
}

export type { NoteSlashCommandActions };

export function createNoteSlashSuggestionExtension(
	actionsRef: NoteSlashCommandActionsRef,
) {
	return Extension.create({
		name: 'noteSlashCommand',

		addOptions() {
			return {
				actionsRef,
			};
		},

		addProseMirrorPlugins() {
			return [
				Suggestion({
					editor: this.editor,
					...createSlashSuggestionOptions(this.options.actionsRef),
				}),
			];
		},
	});
}
