/** Local PC folder / file attach for Krona AI (client + server-safe builders). */

export const MAX_LOCAL_ATTACHMENTS = 2;
export const MAX_LOCAL_FILES_PER_FOLDER = 10;
export const MAX_LOCAL_FILE_BYTES = 48_000;
export const MAX_LOCAL_CONTEXT_CHARS = 48_000;
export const MAX_LOCAL_SOURCE_FILE_BYTES = 2 * 1024 * 1024;
export const AI_FILE_ACCEPT =
	'.txt,.md,.markdown,.json,.csv,.tsv,.rtf,.log,.tex,.ts,.tsx,.js,.jsx,.mjs,.cjs,.css,.scss,.html,.htm,.yml,.yaml,.toml,.ini,.py,.rb,.go,.rs,.java,.kt,.swift,.sql,.xml,.svg,.sh,.bash,.zsh,.gitignore,.dockerignore,.editorconfig';

const TEXT_EXTENSIONS = new Set([
	'.txt',
	'.md',
	'.markdown',
	'.json',
	'.csv',
	'.tsv',
	'.rtf',
	'.log',
	'.tex',
	'.ts',
	'.tsx',
	'.js',
	'.jsx',
	'.mjs',
	'.cjs',
	'.css',
	'.scss',
	'.html',
	'.htm',
	'.yml',
	'.yaml',
	'.toml',
	'.ini',
	'.py',
	'.rb',
	'.go',
	'.rs',
	'.java',
	'.kt',
	'.swift',
	'.sql',
	'.xml',
	'.svg',
	'.sh',
	'.bash',
	'.zsh',
	'.gitignore',
	'.dockerignore',
	'.editorconfig',
]);

const SKIP_PATH_PARTS = new Set([
	'node_modules',
	'.git',
	'.svn',
	'.hg',
	'dist',
	'build',
	'.next',
	'coverage',
	'__pycache__',
	'.turbo',
	'.cache',
	'vendor',
]);

export type AiLocalFileSnippet = {
	path: string;
	content: string;
};

export type AiLocalFolderAttachment = {
	id: string;
	name: string;
	files: AiLocalFileSnippet[];
};

export type AiLocalFolderPayload = {
	name: string;
	files: AiLocalFileSnippet[];
};

function fileExt(name: string): string {
	const base = name.split('/').pop() ?? name;
	const dot = base.lastIndexOf('.');
	if (dot <= 0) {
		// extensionless config-ish names
		if (
			base === 'Dockerfile' ||
			base === 'Makefile' ||
			base === 'LICENSE' ||
			base === 'README'
		) {
			return '';
		}
		return '';
	}
	return base.slice(dot).toLowerCase();
}

function shouldSkipPath(relativePath: string): boolean {
	const parts = relativePath.split(/[/\\]/).filter(Boolean);
	return parts.some((part) => SKIP_PATH_PARTS.has(part));
}

export function isReadableTextFile(name: string): boolean {
	const base = name.split('/').pop() ?? name;
	const lower = base.toLowerCase();
	if (
		lower === '.env' ||
		lower.startsWith('.env.') ||
		lower.endsWith('.pem') ||
		lower.endsWith('.key') ||
		lower === 'credentials.json' ||
		lower === 'service-account.json'
	) {
		return false;
	}
	if (
		base === 'Dockerfile' ||
		base === 'Makefile' ||
		base === 'LICENSE' ||
		base === 'README'
	) {
		return true;
	}
	return TEXT_EXTENSIONS.has(fileExt(name));
}

export function dataTransferHasFiles(dataTransfer: DataTransfer): boolean {
	const types = Array.from(dataTransfer.types ?? []);
	return types.includes('Files');
}

function readFileAsText(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const text = typeof reader.result === 'string' ? reader.result : '';
			resolve(text);
		};
		reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
		reader.readAsText(file.slice(0, MAX_LOCAL_FILE_BYTES));
	});
}

type FileSystemEntryLike = {
	isFile: boolean;
	isDirectory: boolean;
	name: string;
	fullPath?: string;
	file?: (
		success: (file: File) => void,
		error?: (err: DOMException) => void,
	) => void;
	createReader?: () => {
		readEntries: (
			success: (entries: FileSystemEntryLike[]) => void,
			error?: (err: DOMException) => void,
		) => void;
	};
};

async function readAllDirectoryEntries(
	reader: NonNullable<FileSystemEntryLike['createReader']> extends () => infer R
		? R
		: never,
): Promise<FileSystemEntryLike[]> {
	const all: FileSystemEntryLike[] = [];
	for (;;) {
		const batch = await new Promise<FileSystemEntryLike[]>(
			(resolve, reject) => {
				reader.readEntries(resolve, reject);
			},
		);
		if (!batch.length) break;
		all.push(...batch);
	}
	return all;
}

async function walkEntry(
	entry: FileSystemEntryLike,
	prefix: string,
	out: Array<{ path: string; file: File }>,
): Promise<void> {
	const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
	if (shouldSkipPath(rel)) return;

	if (entry.isFile && entry.file) {
		const file = await new Promise<File>((resolve, reject) => {
			entry.file!(resolve, reject);
		});
		if (
			isReadableTextFile(file.name) &&
			file.size > 0 &&
			file.size <= MAX_LOCAL_SOURCE_FILE_BYTES
		) {
			out.push({ path: rel, file });
		}
		return;
	}

	if (entry.isDirectory && entry.createReader) {
		const reader = entry.createReader();
		const children = await readAllDirectoryEntries(reader);
		for (const child of children) {
			await walkEntry(child, rel, out);
			if (out.length >= MAX_LOCAL_FILES_PER_FOLDER * 2) break;
		}
	}
}

/** Collect readable text files from a drag-drop DataTransfer (files or folders). */
export async function collectLocalFilesFromDataTransfer(
	dataTransfer: DataTransfer,
): Promise<{ folderName: string; files: AiLocalFileSnippet[] } | null> {
	const items = dataTransfer.items;
	const collected: Array<{ path: string; file: File }> = [];

	if (items?.length) {
		const entries: FileSystemEntryLike[] = [];
		for (let i = 0; i < items.length; i += 1) {
			const item = items[i];
			if (item.kind !== 'file') continue;
			const entry =
				(
					item as DataTransferItem & {
						webkitGetAsEntry?: () => FileSystemEntryLike | null;
					}
				).webkitGetAsEntry?.() ?? null;
			if (entry) entries.push(entry);
		}

		if (entries.length) {
			for (const entry of entries) {
				await walkEntry(entry, '', collected);
			}
			const rootName =
				entries.length === 1
					? entries[0].name
					: entries[0]?.isDirectory
						? entries[0].name
						: 'Dropped files';
			return await materializeLocalFolder(rootName, collected);
		}
	}

	const fileList = dataTransfer.files;
	if (!fileList?.length) return null;
	return await collectLocalFilesFromFileList(fileList);
}

/** From `<input webkitdirectory>` or multi-file picker. */
export async function collectLocalFilesFromFileList(
	fileList: FileList | File[],
): Promise<{ folderName: string; files: AiLocalFileSnippet[] } | null> {
	const files = Array.from(fileList);
	if (!files.length) return null;

	const collected: Array<{ path: string; file: File }> = [];
	let folderName = 'Selected files';

	for (const file of files) {
		const relative =
			(file as File & { webkitRelativePath?: string }).webkitRelativePath ||
			file.name;
		if (shouldSkipPath(relative)) continue;
		if (
			!isReadableTextFile(file.name) ||
			file.size <= 0 ||
			file.size > MAX_LOCAL_SOURCE_FILE_BYTES
		) {
			continue;
		}
		collected.push({ path: relative, file });
		if (
			(
				file as File & { webkitRelativePath?: string }
			).webkitRelativePath?.includes('/')
		) {
			folderName =
				(
					file as File & { webkitRelativePath?: string }
				).webkitRelativePath!.split('/')[0] || folderName;
		}
	}

	if (collected.length === 1 && !collected[0].path.includes('/')) {
		folderName = collected[0].file.name;
	}

	return materializeLocalFolder(folderName, collected);
}

async function materializeLocalFolder(
	folderName: string,
	collected: Array<{ path: string; file: File }>,
): Promise<{ folderName: string; files: AiLocalFileSnippet[] } | null> {
	const sorted = collected
		.sort((a, b) => a.path.localeCompare(b.path))
		.slice(0, MAX_LOCAL_FILES_PER_FOLDER);

	const snippets: AiLocalFileSnippet[] = [];
	let totalChars = 0;

	for (const item of sorted) {
		if (totalChars >= MAX_LOCAL_CONTEXT_CHARS) break;
		try {
			let content = await readFileAsText(item.file);
			const remaining = MAX_LOCAL_CONTEXT_CHARS - totalChars;
			if (content.length > remaining) {
				content = `${content.slice(0, remaining)}\n…(truncated)`;
			}
			snippets.push({ path: item.path, content });
			totalChars += content.length;
		} catch {
			/* skip unreadable */
		}
	}

	if (!snippets.length) return null;
	return {
		folderName: folderName.trim() || 'Selected folder',
		files: snippets,
	};
}

/** Compact system-prompt block for attached PC folders. */
export function buildAttachedLocalFoldersContext(
	folders: AiLocalFolderPayload[],
): string {
	const limited = folders.slice(0, MAX_LOCAL_ATTACHMENTS);
	if (!limited.length) return '';

	const blocks: string[] = [
		'Attached local folders (files from the user’s computer for this turn). Use them as reference when answering. Do not invent file contents beyond what is shown.',
	];

	let used = 0;
	for (const folder of limited) {
		blocks.push(`Local folder "${folder.name}":`);
		if (!folder.files.length) {
			blocks.push('- (no readable text files)');
			continue;
		}
		for (const file of folder.files.slice(0, MAX_LOCAL_FILES_PER_FOLDER)) {
			const header = `--- file: ${file.path} ---`;
			const body = file.content.trim();
			const chunk = `${header}\n${body}`;
			if (used + chunk.length > MAX_LOCAL_CONTEXT_CHARS) {
				blocks.push('- …(more files omitted)');
				return blocks.join('\n');
			}
			blocks.push(chunk);
			used += chunk.length;
		}
	}

	return blocks.join('\n');
}

export function parseAttachedLocalFolders(
	raw: unknown,
): AiLocalFolderPayload[] {
	if (!raw || typeof raw !== 'object') return [];
	const context = raw as { localFolders?: unknown };
	if (!Array.isArray(context.localFolders)) return [];

	const out: AiLocalFolderPayload[] = [];
	for (const item of context.localFolders.slice(0, MAX_LOCAL_ATTACHMENTS)) {
		if (!item || typeof item !== 'object') continue;
		const row = item as { name?: unknown; files?: unknown };
		const name =
			typeof row.name === 'string' && row.name.trim()
				? row.name.trim()
				: 'Local folder';
		if (!Array.isArray(row.files)) continue;
		const files: AiLocalFileSnippet[] = [];
		for (const file of row.files.slice(0, MAX_LOCAL_FILES_PER_FOLDER)) {
			if (!file || typeof file !== 'object') continue;
			const f = file as { path?: unknown; content?: unknown };
			const path = typeof f.path === 'string' ? f.path.trim() : '';
			const content = typeof f.content === 'string' ? f.content : '';
			if (!path || !content.trim()) continue;
			files.push({
				path: path.slice(0, 400),
				content: content.slice(0, MAX_LOCAL_FILE_BYTES),
			});
		}
		if (files.length) out.push({ name: name.slice(0, 120), files });
	}
	return out;
}
