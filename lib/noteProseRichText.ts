import { parseNoteProseBlock } from '@/lib/noteProseDisplay';
import {
	applyNoteTextFormat,
	type NoteTextFormat,
} from '@/lib/noteFormatting';

export type NoteBlockKind = 'header' | 'subheader1' | 'subheader2' | 'body';

const BLOCK_PREFIX: Record<Exclude<NoteBlockKind, 'body'>, string> = {
	header: '# ',
	subheader1: '## ',
	subheader2: '### ',
};

type InlineToken = {
	text: string;
	bold?: boolean;
	italic?: boolean;
	strike?: boolean;
};

function tokenizeInline(text: string): InlineToken[] {
	const tokens: InlineToken[] = [];
	let i = 0;

	while (i < text.length) {
		if (text.startsWith('**', i)) {
			const close = text.indexOf('**', i + 2);
			if (close !== -1) {
				tokens.push({ text: text.slice(i + 2, close), bold: true });
				i = close + 2;
				continue;
			}
		}
		if (text.startsWith('~~', i)) {
			const close = text.indexOf('~~', i + 2);
			if (close !== -1) {
				tokens.push({ text: text.slice(i + 2, close), strike: true });
				i = close + 2;
				continue;
			}
		}
		if (text[i] === '*' && text[i + 1] !== '*') {
			const close = text.indexOf('*', i + 1);
			if (close !== -1) {
				tokens.push({ text: text.slice(i + 1, close), italic: true });
				i = close + 1;
				continue;
			}
		}

		let next = text.length;
		const boldAt = text.indexOf('**', i);
		const strikeAt = text.indexOf('~~', i);
		const italicAt = text.indexOf('*', i);
		for (const at of [boldAt, strikeAt, italicAt]) {
			if (at !== -1 && at < next) next = at;
		}

		tokens.push({ text: text.slice(i, next) });
		i = next === i ? i + 1 : next;
	}

	return tokens.filter((token) => token.text.length > 0);
}

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

function inlineTokensToHtml(tokens: InlineToken[]): string {
	return tokens
		.map((token) => {
			let html = escapeHtml(token.text);
			if (token.bold) html = `<strong>${html}</strong>`;
			if (token.italic) html = `<em>${html}</em>`;
			if (token.strike) html = `<s>${html}</s>`;
			return html;
		})
		.join('');
}

function serializeInlineNode(node: Node): string {
	if (node.nodeType === Node.TEXT_NODE) {
		return node.textContent ?? '';
	}
	if (node.nodeType !== Node.ELEMENT_NODE) return '';

	const el = node as HTMLElement;
	const tag = el.tagName.toLowerCase();
	const inner = Array.from(el.childNodes).map(serializeInlineNode).join('');

	if (tag === 'strong' || tag === 'b') return `**${inner}**`;
	if (tag === 'em' || tag === 'i') return `*${inner}*`;
	if (tag === 's' || tag === 'strike' || tag === 'del') return `~~${inner}~~`;
	if (tag === 'br') return '';
	return inner;
}

function blockPrefixForKind(kind: NoteBlockKind): string {
	if (kind === 'body') return '';
	return BLOCK_PREFIX[kind];
}

function lineToBlockHtml(line: string): string {
	const { kind, content } = parseNoteProseBlock(line);
	const html = inlineTokensToHtml(tokenizeInline(content));
	return `<div data-kind="${kind}" class="krona-note-block">${html || '<br>'}</div>`;
}

/** Render note markdown as contenteditable HTML. */
export function noteMarkdownToHtml(markdown: string): string {
	if (!markdown) {
		return '<div data-kind="body" class="krona-note-block"><br></div>';
	}
	return markdown.split('\n').map(lineToBlockHtml).join('');
}

function serializeBlockElement(block: HTMLElement): string {
	const kind = (block.getAttribute('data-kind') as NoteBlockKind | null) ?? 'body';
	const content = Array.from(block.childNodes).map(serializeInlineNode).join('');
	return `${blockPrefixForKind(kind)}${content}`;
}

/** Serialize contenteditable root back to markdown. */
export function noteHtmlToMarkdown(root: HTMLElement): string {
	const blocks = Array.from(root.querySelectorAll(':scope > .krona-note-block')) as HTMLElement[];
	if (blocks.length === 0) return '';
	return blocks.map(serializeBlockElement).join('\n');
}

function buildLinePlainToMarkdownMap(line: string): number[] {
	const { content } = parseNoteProseBlock(line);
	const prefixLen = line.length - content.length;
	const map: number[] = [];
	let md = prefixLen;

	for (const token of tokenizeInline(content)) {
		const marker =
			token.bold ? '**' : token.italic ? '*' : token.strike ? '~~' : '';
		if (marker) {
			md += marker.length;
		}
		for (let i = 0; i < token.text.length; i += 1) {
			map.push(md);
			md += 1;
		}
		if (marker) {
			md += marker.length;
		}
	}

	return map;
}

function buildPlainToMarkdownMap(markdown: string): number[] {
	const lines = markdown.split('\n');
	const map: number[] = [];
	let lineStart = 0;

	for (const line of lines) {
		const lineMap = buildLinePlainToMarkdownMap(line);
		for (const mdOffset of lineMap) {
			map.push(lineStart + mdOffset);
		}
		lineStart += line.length + 1;
	}

	return map;
}

function getPlainTextLength(markdown: string): number {
	return buildPlainToMarkdownMap(markdown).length;
}

function plainOffsetToMarkdownOffset(markdown: string, plainOffset: number): number {
	const map = buildPlainToMarkdownMap(markdown);
	if (map.length === 0) return 0;
	if (plainOffset <= 0) return map[0] ?? 0;
	if (plainOffset >= map.length) return markdown.length;
	return map[plainOffset] ?? markdown.length;
}

function markdownOffsetToPlainOffset(markdown: string, mdOffset: number): number {
	const clamped = Math.min(Math.max(mdOffset, 0), markdown.length);
	const lines = markdown.split('\n');
	let plain = 0;
	let md = 0;

	for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
		const line = lines[lineIdx]!;
		const { content } = parseNoteProseBlock(line);
		const prefixLen = line.length - content.length;

		if (clamped < md + prefixLen) {
			return plain;
		}
		md += prefixLen;

		for (const token of tokenizeInline(content)) {
			const marker =
				token.bold ? '**' : token.italic ? '*' : token.strike ? '~~' : '';
			if (marker) {
				if (clamped < md + marker.length) return plain;
				md += marker.length;
			}
			for (let i = 0; i < token.text.length; i += 1) {
				if (clamped <= md) return plain;
				plain += 1;
				md += 1;
			}
			if (marker) {
				if (clamped < md + marker.length) return plain;
				md += marker.length;
			}
		}

		if (lineIdx < lines.length - 1) {
			if (clamped <= md) return plain;
			plain += 1;
			md += 1;
		}
	}

	return plain;
}

function getTextPosition(root: HTMLElement, targetNode: Node, targetOffset: number): number {
	const blocks = Array.from(root.querySelectorAll(':scope > .krona-note-block')) as HTMLElement[];
	let pos = 0;

	for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
		const block = blocks[blockIndex]!;
		if (block === targetNode || block.contains(targetNode)) {
			if (targetNode === block) {
				return pos + Math.min(targetOffset, block.textContent?.length ?? 0);
			}

			const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
			while (walker.nextNode()) {
				const node = walker.currentNode;
				if (node === targetNode) {
					return pos + targetOffset;
				}
				pos += node.textContent?.length ?? 0;
			}
			return pos;
		}

		pos += block.textContent?.length ?? 0;
		if (blockIndex < blocks.length - 1) {
			pos += 1;
		}
	}

	return pos;
}

function resolvePlainPosition(
	root: HTMLElement,
	plainOffset: number,
): { node: Node; offset: number } | null {
	const blocks = Array.from(root.querySelectorAll(':scope > .krona-note-block')) as HTMLElement[];
	let remaining = plainOffset;

	for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
		const block = blocks[blockIndex]!;
		const blockTextLen = block.textContent?.length ?? 0;

		if (remaining <= blockTextLen) {
			const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
			let pos = 0;
			while (walker.nextNode()) {
				const node = walker.currentNode;
				const len = node.textContent?.length ?? 0;
				if (pos + len >= remaining) {
					return { node, offset: remaining - pos };
				}
				pos += len;
			}
			return { node: block, offset: block.childNodes.length };
		}

		remaining -= blockTextLen;
		if (blockIndex < blocks.length - 1) {
			if (remaining === 0) {
				return { node: block, offset: block.childNodes.length };
			}
			remaining -= 1;
		}
	}

	const last = blocks[blocks.length - 1];
	if (!last) return null;
	return { node: last, offset: last.childNodes.length };
}

function setTextRange(root: HTMLElement, plainStart: number, plainEnd: number) {
	const start = resolvePlainPosition(root, plainStart);
	const end = resolvePlainPosition(root, plainEnd);
	if (!start || !end) return;

	const range = document.createRange();
	range.setStart(start.node, start.offset);
	range.setEnd(end.node, end.offset);
	const sel = window.getSelection();
	sel?.removeAllRanges();
	sel?.addRange(range);
}

export function captureNoteEditorSelection(
	root: HTMLElement,
	markdown: string,
): { start: number; end: number } {
	const sel = window.getSelection();
	if (!sel || sel.rangeCount === 0 || !root.contains(sel.anchorNode)) {
		return { start: 0, end: 0 };
	}

	const range = sel.getRangeAt(0);
	const plainStart = getTextPosition(root, range.startContainer, range.startOffset);
	const plainEnd = getTextPosition(root, range.endContainer, range.endOffset);
	const start = plainOffsetToMarkdownOffset(markdown, plainStart);
	const end = plainOffsetToMarkdownOffset(markdown, plainEnd);
	return { start: Math.min(start, end), end: Math.max(start, end) };
}

export function restoreNoteEditorSelection(
	root: HTMLElement,
	markdown: string,
	mdStart: number,
	mdEnd: number,
) {
	const plainStart = markdownOffsetToPlainOffset(markdown, mdStart);
	const plainEnd = markdownOffsetToPlainOffset(markdown, mdEnd);
	setTextRange(root, plainStart, plainEnd);
	root.focus({ preventScroll: true });
}

export function applyFormatToNoteEditor(
	root: HTMLElement,
	markdown: string,
	format: NoteTextFormat,
	selection?: { start: number; end: number },
): { markdown: string; selectionStart: number; selectionEnd: number } {
	const { start, end } = selection ?? captureNoteEditorSelection(root, markdown);
	const result = applyNoteTextFormat(markdown, start, end, format);
	return {
		markdown: result.text,
		selectionStart: result.selectionStart,
		selectionEnd: result.selectionEnd,
	};
}

export function normalizeNoteEditorDom(root: HTMLElement) {
	let blocks = Array.from(root.querySelectorAll(':scope > .krona-note-block')) as HTMLElement[];
	if (blocks.length === 0) {
		root.innerHTML = noteMarkdownToHtml('');
		return;
	}

	for (const block of blocks) {
		if (!block.getAttribute('data-kind')) {
			block.setAttribute('data-kind', 'body');
		}
		block.classList.add('krona-note-block');
	}

	blocks = Array.from(root.querySelectorAll(':scope > .krona-note-block'));
	for (const node of Array.from(root.childNodes)) {
		if (node instanceof HTMLElement && !node.classList.contains('krona-note-block')) {
			const body = document.createElement('div');
			body.setAttribute('data-kind', 'body');
			body.className = 'krona-note-block';
			body.innerHTML = node.innerHTML;
			root.replaceChild(body, node);
		} else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
			const body = document.createElement('div');
			body.setAttribute('data-kind', 'body');
			body.className = 'krona-note-block';
			body.textContent = node.textContent;
			root.insertBefore(body, node);
			root.removeChild(node);
		}
	}
}

export function insertNoteBlockAfter(root: HTMLElement, block: HTMLElement) {
	const next = document.createElement('div');
	next.setAttribute('data-kind', 'body');
	next.className = 'krona-note-block';
	next.innerHTML = '<br>';
	block.after(next);

	const range = document.createRange();
	range.selectNodeContents(next);
	range.collapse(true);
	const sel = window.getSelection();
	sel?.removeAllRanges();
	sel?.addRange(range);
}

export function getNoteEditorPlainLength(markdown: string): number {
	return getPlainTextLength(markdown);
}
