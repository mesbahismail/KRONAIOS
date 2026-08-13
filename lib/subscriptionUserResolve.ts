import type { SupabaseClient } from '@supabase/supabase-js';

const AUTH_USERS_PAGE_SIZE = 1000;
const AUTH_USERS_MAX_PAGES = 50;

/** Map a checkout / webhook customer email to a Supabase auth user id (auth only). */
export async function resolveUserIdByEmail(
	admin: SupabaseClient,
	email: string,
): Promise<string | null> {
	const normalized = email.trim().toLowerCase();
	if (!normalized) return null;

	// Prefer auth.users — never trust writable personal.email_address.
	for (let page = 1; page <= AUTH_USERS_MAX_PAGES; page += 1) {
		const { data: authData, error: authError } = await admin.auth.admin.listUsers({
			page,
			perPage: AUTH_USERS_PAGE_SIZE,
		});

		if (authError) {
			console.warn('[subscription] auth email lookup failed:', authError.message);
			return null;
		}

		const match = authData.users.find(
			(user) => user.email?.trim().toLowerCase() === normalized,
		);
		if (match) return match.id;

		if (authData.users.length < AUTH_USERS_PAGE_SIZE) break;
	}

	return null;
}

/**
 * Resolve webhook entitlement target.
 * Custom `user_id` is accepted only when it exists and matches Lemon `user_email`
 * (when email is present). Otherwise fall back to auth email lookup.
 */
export async function resolveWebhookUserId(
	admin: SupabaseClient,
	options: {
		customUserId: string | null;
		customerEmail: string | null;
	},
): Promise<string | null> {
	const email = options.customerEmail?.trim().toLowerCase() || null;
	const customId = options.customUserId?.trim() || null;

	if (customId) {
		const { data, error } = await admin.auth.admin.getUserById(customId);
		if (error || !data?.user) {
			console.warn(
				'[subscription] webhook custom user_id not found; falling back to email',
				{ customId },
			);
		} else {
			const authEmail = data.user.email?.trim().toLowerCase() || null;

			if (!email) {
				// No Lemon email to verify against — accept the custom id.
				return customId;
			}

			if (authEmail && email === authEmail) {
				return customId;
			}

			// Webhook email present but auth email missing or mismatched:
			// never trust customId; resolve by Lemon email instead.
			console.warn(
				'[subscription] webhook user_id/email mismatch or missing auth email; using email',
				{ customId, email, authEmail },
			);
		}
	}

	if (email) {
		return resolveUserIdByEmail(admin, email);
	}

	return null;
}
