import 'server-only';

import {
	ACQUISITION_COOKIE,
	type AcquisitionAttribution,
	parseAcquisitionCookie,
} from '@/lib/acquisition';
import { createAdminClient } from '@/utils/supabase/admin';

/** Persist first-touch acquisition onto personal.app_settings (idempotent). */
export async function persistUserAcquisition(
	userId: string,
	attribution: AcquisitionAttribution | null | undefined,
): Promise<void> {
	if (!userId || !attribution?.source) return;

	try {
		const admin = createAdminClient();

		for (let attempt = 0; attempt < 4; attempt += 1) {
			const { data: row, error: readError } = await admin
				.from('personal')
				.select('app_settings')
				.eq('user_id', userId)
				.maybeSingle();

			if (readError) {
				console.warn('[acquisition] read failed:', readError.message);
				return;
			}

			if (!row) {
				// Trigger may still be creating the personal row.
				await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
				continue;
			}

			const current =
				row.app_settings && typeof row.app_settings === 'object'
					? (row.app_settings as Record<string, unknown>)
					: {};

			const existing = current.acquisition;
			if (
				existing &&
				typeof existing === 'object' &&
				typeof (existing as { source?: unknown }).source === 'string' &&
				String((existing as { source: string }).source).trim()
			) {
				// First-touch: never overwrite an already-stored source.
				return;
			}

			const nextSettings = {
				...current,
				acquisition: {
					source: attribution.source,
					medium: attribution.medium,
					campaign: attribution.campaign,
					content: attribution.content,
					term: attribution.term,
					referrer: attribution.referrer,
					landingPath: attribution.landingPath,
					capturedAt: attribution.capturedAt,
				},
			};

			const { error: writeError } = await admin
				.from('personal')
				.update({ app_settings: nextSettings })
				.eq('user_id', userId);

			if (writeError) {
				console.warn('[acquisition] write failed:', writeError.message);
			}
			return;
		}

		console.warn('[acquisition] personal row missing after retries for', userId);
	} catch (err) {
		console.warn('[acquisition] persist failed:', err);
	}
}

export function attributionFromCookieValue(
	raw: string | null | undefined,
): AcquisitionAttribution | null {
	return parseAcquisitionCookie(raw);
}

export async function persistAcquisitionFromCookieStore(
	userId: string,
	cookieValue: string | undefined,
): Promise<void> {
	await persistUserAcquisition(userId, attributionFromCookieValue(cookieValue));
}

export { ACQUISITION_COOKIE };
