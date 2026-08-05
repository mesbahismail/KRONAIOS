/** Client/server helpers for image context attachments. Nothing is persisted. */

export const MAX_MEDIA_ATTACHMENTS = 3;
export const MAX_IMAGE_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_MEDIA_CONTEXT_CHARS = 3_800_000;
const MAX_PREPARED_IMAGE_CHARS = 1_200_000;
const MAX_IMAGE_DIMENSION = 1280;

export type AiMediaAttachment = {
	id: string;
	name: string;
	kind: 'image';
	/** Compressed image sent directly to the vision model. */
	images: string[];
	previewUrl: string;
};

export type AiMediaPayload = Pick<
	AiMediaAttachment,
	'name' | 'kind' | 'images'
>;

export function fileListHasMedia(files: FileList | File[]): boolean {
	return Array.from(files).some((file) => file.type.startsWith('image/'));
}

function canvasDataUrl(
	source: CanvasImageSource,
	width: number,
	height: number,
	maxDimension: number,
	quality: number,
): string {
	const scale = Math.min(1, maxDimension / Math.max(width, height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(width * scale));
	canvas.height = Math.max(1, Math.round(height * scale));
	const context = canvas.getContext('2d');
	if (!context) throw new Error('Canvas is unavailable');
	context.drawImage(source, 0, 0, canvas.width, canvas.height);
	return canvas.toDataURL('image/jpeg', quality);
}

function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('Could not decode image'));
		image.src = url;
	});
}

async function prepareImage(file: File): Promise<AiMediaAttachment> {
	if (file.size > MAX_IMAGE_FILE_BYTES) {
		throw new Error(`${file.name} is larger than 8 MB.`);
	}
	const objectUrl = URL.createObjectURL(file);
	try {
		const image = await loadImage(objectUrl);
		let dataUrl = '';
		for (const [dimension, quality] of [
			[MAX_IMAGE_DIMENSION, 0.78],
			[1024, 0.7],
			[800, 0.62],
		] as const) {
			dataUrl = canvasDataUrl(
				image,
				image.naturalWidth,
				image.naturalHeight,
				dimension,
				quality,
			);
			if (dataUrl.length <= MAX_PREPARED_IMAGE_CHARS) break;
		}
		if (dataUrl.length > MAX_PREPARED_IMAGE_CHARS) {
			throw new Error(
				`${file.name} could not be compressed below the safe limit.`,
			);
		}
		return {
			id: crypto.randomUUID(),
			name: file.name,
			kind: 'image',
			images: [dataUrl],
			previewUrl: dataUrl,
		};
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}

export async function prepareMediaFiles(
	files: FileList | File[],
	availableSlots: number,
): Promise<AiMediaAttachment[]> {
	const selected = Array.from(files)
		.filter((file) => file.type.startsWith('image/'))
		.slice(0, Math.max(0, availableSlots));
	const attachments: AiMediaAttachment[] = [];
	for (const file of selected) {
		attachments.push(await prepareImage(file));
	}
	return attachments;
}

export function parseAttachedMedia(raw: unknown): AiMediaPayload[] {
	if (!raw || typeof raw !== 'object') return [];
	const media = (raw as { media?: unknown }).media;
	if (!Array.isArray(media)) return [];

	let usedChars = 0;
	const out: AiMediaPayload[] = [];
	for (const item of media.slice(0, MAX_MEDIA_ATTACHMENTS)) {
		if (!item || typeof item !== 'object') continue;
		const row = item as { name?: unknown; kind?: unknown; images?: unknown };
		if (row.kind !== 'image') continue;
		const kind = 'image' as const;
		const name =
			typeof row.name === 'string' && row.name.trim()
				? row.name.trim().slice(0, 160)
				: 'Attached image';
		if (!Array.isArray(row.images)) continue;
		const images: string[] = [];
		for (const image of row.images.slice(0, 1)) {
			if (typeof image !== 'string') continue;
			if (!/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(image)) {
				continue;
			}
			if (usedChars + image.length > MAX_MEDIA_CONTEXT_CHARS) break;
			images.push(image);
			usedChars += image.length;
		}
		if (images.length) out.push({ name, kind, images });
	}
	return out;
}
