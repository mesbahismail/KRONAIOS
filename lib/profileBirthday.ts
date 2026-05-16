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
