export type NoteProseBlock = {
	type: 'prose';
	text: string;
};

export type NoteTableBlock = {
	type: 'table';
	id: number;
	rows: string[][];
};

export type NoteContentBlock = NoteProseBlock | NoteTableBlock;

function parseTableRow(line: string): string[] | null {
	const trimmed = line.trim();
	if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
	return trimmed
		.slice(1, -1)
		.split('|')
		.map((cell) => cell.trim());
}

function isSeparatorRow(cells: string[]): boolean {
	return (
		cells.length > 0 &&
		cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()))
	);
}

function normalizeTableRows(rows: string[][]): string[][] {
	if (rows.length === 0) return [['']];
	const colCount = Math.max(...rows.map((row) => row.length), 1);
	return rows.map((row) => {
		const next = [...row];
		while (next.length < colCount) next.push('');
		return next.slice(0, colCount);
	});
}

export function tableRowsToMarkdown(rows: string[][]): string {
	const normalized = normalizeTableRows(rows);
	const colCount = normalized[0]?.length ?? 1;
	const header = normalized[0] ?? Array(colCount).fill('');
	const bodyRows = normalized.slice(1);

	const headerLine = `| ${header.map((cell) => cell || ' ').join(' | ')} |`;
	const separatorLine = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
	const dataLines =
		bodyRows.length > 0
			? bodyRows.map(
					(row) =>
						`| ${Array.from({ length: colCount }, (_, index) => row[index] || ' ').join(' | ')} |`,
				)
			: [`| ${Array.from({ length: colCount }, () => ' ').join(' | ')} |`];

	return [headerLine, separatorLine, ...dataLines].join('\n');
}

/** Build table data for the visual editor (row 0 = header). */
export function createTableData(columns: number, dataRows: number): string[][] {
	const cols = Math.max(1, Math.min(8, Math.round(columns)));
	const rows = Math.max(1, Math.min(12, Math.round(dataRows)));
	const header = Array.from({ length: cols }, (_, index) => `Column ${index + 1}`);
	const body = Array.from({ length: rows }, () => Array(cols).fill(''));
	return [header, ...body];
}

/** @deprecated Use createTableData — kept for compatibility. */
export function buildMarkdownTable(columns: number, dataRows: number): string {
	return tableRowsToMarkdown(createTableData(columns, dataRows));
}

export function parseNoteContentBlocks(prose: string): NoteContentBlock[] {
	const lines = prose.split('\n');
	const blocks: NoteContentBlock[] = [];
	const proseBuffer: string[] = [];
	let tableId = 0;

	const flushProse = () => {
		if (proseBuffer.length === 0) return;
		blocks.push({ type: 'prose', text: proseBuffer.join('\n') });
		proseBuffer.length = 0;
	};

	let index = 0;
	while (index < lines.length) {
		const headerCells = parseTableRow(lines[index]);
		if (headerCells && index + 1 < lines.length) {
			const separatorCells = parseTableRow(lines[index + 1]);
			if (separatorCells && isSeparatorRow(separatorCells)) {
				flushProse();
				const tableRows = [headerCells];
				index += 2;
				while (index < lines.length) {
					const rowCells = parseTableRow(lines[index]);
					if (!rowCells || isSeparatorRow(rowCells)) break;
					tableRows.push(rowCells);
					index += 1;
				}
				blocks.push({
					type: 'table',
					id: tableId++,
					rows: normalizeTableRows(tableRows),
				});
				continue;
			}
		}
		proseBuffer.push(lines[index]);
		index += 1;
	}
	flushProse();

	if (blocks.length === 0) {
		return [{ type: 'prose', text: '' }];
	}
	return blocks;
}

export function serializeNoteContentBlocks(blocks: NoteContentBlock[]): string {
	const parts: string[] = [];
	for (const block of blocks) {
		if (block.type === 'prose') {
			parts.push(block.text);
		} else if (block.rows.length > 0) {
			parts.push(tableRowsToMarkdown(block.rows));
		}
	}
	return parts.join('\n\n').replace(/\n{3,}/g, '\n\n');
}

export function insertTableBlock(
	prose: string,
	columns: number,
	dataRows: number,
): string {
	return insertTableAtProseCursor(prose, prose.length, columns, dataRows);
}

function serializedBlockLength(block: NoteContentBlock): number {
	if (block.type === 'prose') return block.text.length;
	return tableRowsToMarkdown(block.rows).length;
}

function insertTableAtCursorInBlocks(
	blocks: NoteContentBlock[],
	cursor: number,
	tableBlock: NoteTableBlock,
): NoteContentBlock[] {
	const result: NoteContentBlock[] = [];
	let pos = 0;
	let inserted = false;

	for (let i = 0; i < blocks.length; i += 1) {
		const block = blocks[i]!;
		const separatorLen = result.length > 0 ? 2 : 0;
		const blockStart = pos + separatorLen;
		const contentLen = serializedBlockLength(block);
		const blockEnd = blockStart + contentLen;

		if (!inserted && cursor <= blockStart) {
			result.push(tableBlock);
			inserted = true;
		}

		if (
			!inserted &&
			block.type === 'prose' &&
			cursor >= blockStart &&
			cursor <= blockEnd
		) {
			const localCursor = cursor - blockStart;
			const before = block.text.slice(0, localCursor);
			const after = block.text.slice(localCursor);
			if (before.length > 0) result.push({ type: 'prose', text: before });
			result.push(tableBlock);
			result.push({ type: 'prose', text: after });
			inserted = true;
			pos = blockEnd;
			continue;
		}

		result.push(block);

		if (
			!inserted &&
			block.type === 'table' &&
			cursor > blockStart &&
			cursor <= blockEnd
		) {
			result.push(tableBlock);
			inserted = true;
		}

		pos = blockEnd;
	}

	if (!inserted) {
		result.push(tableBlock);
		result.push({ type: 'prose', text: '' });
	}

	return result;
}

/** Insert a table at a markdown cursor position within a prose segment. */
export function insertTableAtProseCursor(
	prose: string,
	cursor: number,
	columns: number,
	dataRows: number,
): string {
	const safeCursor = Math.max(0, Math.min(cursor, prose.length));
	const tableBlock: NoteTableBlock = {
		type: 'table',
		id: Date.now(),
		rows: createTableData(columns, dataRows),
	};
	const blocks = parseNoteContentBlocks(prose);
	return serializeNoteContentBlocks(
		insertTableAtCursorInBlocks(blocks, safeCursor, tableBlock),
	);
}
