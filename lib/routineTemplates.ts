import type { RoutineItem } from '@/lib/routine';

const STORAGE_KEY = 'krona-routine-templates-v1';

export type RoutineTemplate = {
	id: string;
	name: string;
	items: RoutineItem[];
	updatedAt: number;
};

type StoredShape = { templates: RoutineTemplate[] };

function readRaw(): StoredShape {
	if (typeof window === 'undefined') return { templates: [] };
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return { templates: [] };
		const parsed = JSON.parse(raw) as StoredShape;
		return {
			templates: Array.isArray(parsed.templates) ? parsed.templates : [],
		};
	} catch {
		return { templates: [] };
	}
}

function writeRaw(data: StoredShape) {
	if (typeof window === 'undefined') return;
	window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function loadRoutineTemplates(): RoutineTemplate[] {
	return readRaw().templates.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveRoutineTemplate(name: string, items: RoutineItem[]): RoutineTemplate {
	const trimmed = name.trim() || 'Untitled template';
	const id =
		typeof crypto !== 'undefined' && 'randomUUID' in crypto
			? crypto.randomUUID()
			: `tpl-${Date.now()}`;
	const next: RoutineTemplate = {
		id,
		name: trimmed,
		items: items.map((i) => ({ ...i })),
		updatedAt: Date.now(),
	};
	const { templates } = readRaw();
	writeRaw({ templates: [next, ...templates].slice(0, 40) });
	return next;
}

export function upsertRoutineTemplate(template: RoutineTemplate) {
	const { templates } = readRaw();
	writeRaw({
		templates: [
			{ ...template, updatedAt: Date.now() },
			...templates.filter((t) => t.id !== template.id),
		],
	});
}

export function deleteRoutineTemplate(id: string) {
	const { templates } = readRaw();
	writeRaw({ templates: templates.filter((t) => t.id !== id) });
}
