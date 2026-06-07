/** Parse birth date from `<input type="date">` or common typed formats. */
export function parseBirthDateInput(raw: string): string | null {
	const trimmed = raw.trim();
	if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

	const us = trimmed.match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})$/);
	if (us) {
		const month = us[1].padStart(2, '0');
		const day = us[2].padStart(2, '0');
		const year = us[3];
		return `${year}-${month}-${day}`;
	}

	const eu = trimmed.match(/^(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})$/);
	if (eu) {
		const day = eu[1].padStart(2, '0');
		const month = eu[2].padStart(2, '0');
		const year = eu[3];
		return `${year}-${month}-${day}`;
	}

	return null;
}

/** Normalize birthday from `personal.birthday` or auth `user_metadata.birth_date`. */
export function resolveBirthday(
	personalBirthday: string | null | undefined,
	userMetadata?: Record<string, unknown> | null,
): string {
	if (personalBirthday) {
		const raw = String(personalBirthday);
		if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
	}
	const meta = userMetadata?.birth_date;
	if (typeof meta === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(meta)) {
		return meta;
	}
	return '';
}

export function hasBirthday(
	personalBirthday: string | null | undefined,
	userMetadata?: Record<string, unknown> | null,
): boolean {
	return resolveBirthday(personalBirthday, userMetadata).length > 0;
}
