import { parseNoteProseBlock } from '@/lib/noteProseDisplay';
import { NOTE_SOFT_BREAK } from '@/lib/noteProseRichText';
import {
	formatNoteEditorTimestamp,
	noteTitle,
	parseNoteBodyBlocks,
	type ChecklistLine,
} from '@/lib/notes';
import { parseNoteContentBlocks } from '@/lib/noteTables';

export type NoteExportInput = {
	title: string;
	body: string;
	updatedAt?: string;
};

type InlineToken = {
	text: string;
	bold?: boolean;
	italic?: boolean;
	strike?: boolean;
};

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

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

function inlineMarkdownToHtml(text: string): string {
	return text
		.split(NOTE_SOFT_BREAK)
		.map((segment) =>
			tokenizeInline(segment)
				.map((token) => {
					let html = escapeHtml(token.text);
					if (token.bold) html = `<strong>${html}</strong>`;
					if (token.italic) html = `<em>${html}</em>`;
					if (token.strike) html = `<s>${html}</s>`;
					return html;
				})
				.join(''),
		)
		.join('<br>');
}

function inlineMarkdownToPlain(text: string): string {
	return text
		.split(NOTE_SOFT_BREAK)
		.map((segment) => tokenizeInline(segment).map((token) => token.text).join(''))
		.join('\n');
}

function proseLineToHtml(line: string): string {
	const { kind, content } = parseNoteProseBlock(line);
	const inner = inlineMarkdownToHtml(content);
	switch (kind) {
		case 'header':
			return `<h1>${inner || '&nbsp;'}</h1>`;
		case 'subheader1':
			return `<h2>${inner || '&nbsp;'}</h2>`;
		case 'subheader2':
			return `<h3>${inner || '&nbsp;'}</h3>`;
		default:
			return `<p>${inner || '&nbsp;'}</p>`;
	}
}

function proseLineToPlain(line: string): { text: string; level: 0 | 1 | 2 | 3 } {
	const { kind, content } = parseNoteProseBlock(line);
	const text = inlineMarkdownToPlain(content);
	if (kind === 'header') return { text, level: 1 };
	if (kind === 'subheader1') return { text, level: 2 };
	if (kind === 'subheader2') return { text, level: 3 };
	return { text, level: 0 };
}

function proseTextToHtml(text: string): string {
	const lines = text.split('\n');
	const parts: string[] = [];
	const bullets: string[] = [];

	const flushBullets = () => {
		if (bullets.length === 0) return;
		parts.push(
			`<ul>${bullets.map((line) => `<li>${inlineMarkdownToHtml(line.slice(2))}</li>`).join('')}</ul>`,
		);
		bullets.length = 0;
	};

	for (const line of lines) {
		if (line.startsWith('- ')) {
			bullets.push(line);
			continue;
		}
		flushBullets();
		if (line.trim().length === 0) {
			parts.push('<p>&nbsp;</p>');
			continue;
		}
		parts.push(proseLineToHtml(line));
	}
	flushBullets();
	return parts.join('\n');
}

function proseTextToPlainSegments(
	text: string,
): Array<{ text: string; level: 0 | 1 | 2 | 3; bullet?: boolean }> {
	const lines = text.split('\n');
	const segments: Array<{ text: string; level: 0 | 1 | 2 | 3; bullet?: boolean }> = [];

	for (const line of lines) {
		if (line.startsWith('- ')) {
			segments.push({
				text: inlineMarkdownToPlain(line.slice(2)),
				level: 0,
				bullet: true,
			});
			continue;
		}
		if (line.trim().length === 0) {
			segments.push({ text: '', level: 0 });
			continue;
		}
		segments.push(proseLineToPlain(line));
	}
	return segments;
}

function tableRowsToHtml(rows: string[][]): string {
	if (rows.length === 0) return '';
	const [header, ...body] = rows;
	const headerHtml = (header ?? [])
		.map((cell) => `<th>${escapeHtml(cell) || '&nbsp;'}</th>`)
		.join('');
	const bodyHtml = body
		.map(
			(row) =>
				`<tr>${row.map((cell) => `<td>${escapeHtml(cell) || '&nbsp;'}</td>`).join('')}</tr>`,
		)
		.join('');
	return `<table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`;
}

function tableRowsToPlain(rows: string[][]): string[] {
	return rows.map((row) => row.map((cell) => cell.trim() || ' ').join(' | '));
}

function checklistItemToHtml(item: ChecklistLine): string {
	const mark = item.checked ? '☑' : '☐';
	const hours =
		item.assignedHours != null && item.assignedHours > 0
			? ` <span class="muted">(${item.assignedHours}h)</span>`
			: '';
	return `<li>${mark} ${inlineMarkdownToHtml(item.text)}${hours}</li>`;
}

function checklistItemToPlain(item: ChecklistLine): string {
	const mark = item.checked ? '[x]' : '[ ]';
	const hours =
		item.assignedHours != null && item.assignedHours > 0
			? ` (${item.assignedHours}h)`
			: '';
	return `${mark} ${inlineMarkdownToPlain(item.text)}${hours}`;
}

function proseBlockToHtml(prose: string): string {
	return parseNoteContentBlocks(prose)
		.map((block) => {
			if (block.type === 'table') return tableRowsToHtml(block.rows);
			return proseTextToHtml(block.text);
		})
		.join('\n');
}

function proseBlockToPlain(prose: string): Array<{ text: string; level: 0 | 1 | 2 | 3; bullet?: boolean }> {
	const segments: Array<{ text: string; level: 0 | 1 | 2 | 3; bullet?: boolean }> = [];
	for (const block of parseNoteContentBlocks(prose)) {
		if (block.type === 'table') {
			for (const row of tableRowsToPlain(block.rows)) {
				segments.push({ text: row, level: 0 });
			}
			segments.push({ text: '', level: 0 });
			continue;
		}
		segments.push(...proseTextToPlainSegments(block.text));
	}
	return segments;
}

export function buildNoteExportBodyHtml(body: string): string {
	const blocks = parseNoteBodyBlocks(body);
	const parts: string[] = [];

	for (const block of blocks) {
		if (block.type === 'prose') {
			if (block.text.trim().length === 0) continue;
			parts.push(proseBlockToHtml(block.text));
			continue;
		}

		const group = block.group;
		if (group.projectName === null && group.items.length === 0) continue;

		const label = group.projectName ?? 'Tasks';
		const meta = group.isTaskFolder ? 'Tasks folder' : group.noteOnly ? 'Note only' : 'Project';
		parts.push(
			`<section class="task-group"><h3>${escapeHtml(label)}</h3><p class="muted">${escapeHtml(meta)}</p>`,
		);
		if (group.items.length === 0) {
			parts.push('<p class="muted">No tasks yet.</p>');
		} else {
			parts.push(`<ul class="tasks">${group.items.map(checklistItemToHtml).join('')}</ul>`);
		}
		parts.push('</section>');
	}

	return parts.join('\n') || '<p class="muted">No content yet.</p>';
}

function buildNoteExportDocumentHtml(input: NoteExportInput): string {
	const displayTitle = noteTitle(input.title, input.body);
	const meta = input.updatedAt
		? `<p class="meta">Last edited ${escapeHtml(formatNoteEditorTimestamp(input.updatedAt))}</p>`
		: '';
	const bodyHtml = buildNoteExportBodyHtml(input.body);

	return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:w="urn:schemas-microsoft-com:office:word"
  xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${escapeHtml(displayTitle)}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #111; line-height: 1.6; margin: 48px; }
  h1.title { font-family: Helvetica, Arial, sans-serif; font-size: 28px; margin: 0 0 8px; }
  .meta { font-family: Helvetica, Arial, sans-serif; font-size: 12px; color: #666; margin: 0 0 24px; }
  h1 { font-size: 24px; margin: 20px 0 8px; }
  h2 { font-size: 20px; margin: 18px 0 8px; }
  h3 { font-size: 17px; margin: 16px 0 6px; }
  p { margin: 0 0 10px; }
  ul { margin: 0 0 12px 20px; padding: 0; }
  li { margin: 0 0 4px; }
  .task-group { border: 1px solid #ddd; border-radius: 12px; padding: 16px; margin: 0 0 16px; }
  .muted { color: #666; font-size: 13px; }
  table { border-collapse: collapse; width: 100%; margin: 0 0 16px; }
  th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #f5f5f5; font-weight: 600; }
</style>
</head>
<body>
  <h1 class="title">${escapeHtml(displayTitle)}</h1>
  ${meta}
  ${bodyHtml}
</body>
</html>`;
}

export function noteExportFilename(input: NoteExportInput, ext: 'pdf' | 'doc'): string {
	const base = noteTitle(input.title, input.body)
		.replace(/[^\w\s-]/g, '')
		.trim()
		.replace(/\s+/g, '-')
		.slice(0, 80);
	return `${base || 'note'}.${ext}`;
}

function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = filename;
	anchor.rel = 'noopener';
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
}

export function exportNoteAsDoc(input: NoteExportInput) {
	const html = buildNoteExportDocumentHtml(input);
	const blob = new Blob(['\ufeff', html], {
		type: 'application/msword;charset=utf-8',
	});
	downloadBlob(blob, noteExportFilename(input, 'doc'));
}

type PdfSegment = { text: string; level: 0 | 1 | 2 | 3; bullet?: boolean };

function buildNoteExportPlainSegments(input: NoteExportInput): PdfSegment[] {
	const segments: PdfSegment[] = [
		{ text: noteTitle(input.title, input.body), level: 1 },
	];
	if (input.updatedAt) {
		segments.push({
			text: `Last edited ${formatNoteEditorTimestamp(input.updatedAt)}`,
			level: 0,
		});
	}
	segments.push({ text: '', level: 0 });

	for (const block of parseNoteBodyBlocks(input.body)) {
		if (block.type === 'prose') {
			if (block.text.trim().length === 0) continue;
			segments.push(...proseBlockToPlain(block.text));
			continue;
		}

		const group = block.group;
		if (group.projectName === null && group.items.length === 0) continue;

		segments.push({ text: group.projectName ?? 'Tasks', level: 2 });
		if (group.items.length === 0) {
			segments.push({ text: 'No tasks yet.', level: 0 });
		} else {
			for (const item of group.items) {
				segments.push({ text: checklistItemToPlain(item), level: 0, bullet: true });
			}
		}
		segments.push({ text: '', level: 0 });
	}

	if (segments.length <= 2) {
		segments.push({ text: 'No content yet.', level: 0 });
	}
	return segments;
}

export async function exportNoteAsPdf(input: NoteExportInput) {
	const { jsPDF } = await import('jspdf');
	const doc = new jsPDF({ unit: 'pt', format: 'a4' });
	const margin = 48;
	const pageWidth = doc.internal.pageSize.getWidth();
	const pageHeight = doc.internal.pageSize.getHeight();
	const maxWidth = pageWidth - margin * 2;
	let y = margin;

	const ensureSpace = (lineHeight: number) => {
		if (y + lineHeight <= pageHeight - margin) return;
		doc.addPage();
		y = margin;
	};

	const fontSizeForLevel = (level: 0 | 1 | 2 | 3) => {
		if (level === 1) return 22;
		if (level === 2) return 16;
		if (level === 3) return 14;
		return 11;
	};

	for (const segment of buildNoteExportPlainSegments(input)) {
		const fontSize = fontSizeForLevel(segment.level);
		const lineHeight = fontSize * 1.45;
		doc.setFontSize(fontSize);
		doc.setFont('helvetica', segment.level > 0 ? 'bold' : 'normal');

		const prefix = segment.bullet ? '• ' : '';
		const content = segment.text.length === 0 ? ' ' : `${prefix}${segment.text}`;
		const wrapped = doc.splitTextToSize(content, maxWidth) as string[];

		for (const line of wrapped) {
			ensureSpace(lineHeight);
			doc.text(line, margin, y);
			y += lineHeight;
		}
	}

	doc.save(noteExportFilename(input, 'pdf'));
}
