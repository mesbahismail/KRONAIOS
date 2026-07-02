import type { SupabaseClient } from '@supabase/supabase-js';

/** Map a checkout / webhook customer email to a Supabase auth user id. */
export async function resolveUserIdByEmail(
	admin: SupabaseClient,
	email: string,
): Promise<string | null> {
	const normalized = email.trim().toLowerCase();
	if (!normalized) return null;

	const { data: personalRow, error: personalError } = await admin
		.from('personal')
		.select('user_id')
		.ilike('email_address', normalized)
		.limit(1)
		.maybeSingle();

	if (personalError) {
		console.warn('[subscription] personal email lookup failed:', personalError.message);
	}

	if (personalRow?.user_id) {
		return personalRow.user_id;
	}

	const { data: authData, error: authError } = await admin.auth.admin.listUsers({
		page: 1,
		perPage: 1000,
	});

	if (authError) {
		console.warn('[subscription] auth email lookup failed:', authError.message);
		return null;
	}

	const match = authData.users.find(
		(user) => user.email?.trim().toLowerCase() === normalized,
	);
	return match?.id ?? null;
}
