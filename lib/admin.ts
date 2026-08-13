import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import type { UserRole } from '@/lib/userRole';

/** Built-in admin emails (also grantable via ADMIN_EMAILS env). */
const DEFAULT_ADMIN_EMAILS = [
	'mesbahismailone@gmail.com',
	'chaabane.o@gmail.com',
	'aymanoulad1@gmail.com',
	'nberehail@gmail.com',
] as const;

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

/** Comma-separated extra admins from ADMIN_EMAILS (server env). */
export function getAdminEmailAllowlist(): readonly string[] {
	const extra = process.env.ADMIN_EMAILS?.trim();
	if (!extra) return DEFAULT_ADMIN_EMAILS;

	const fromEnv = extra
		.split(',')
		.map((e) => normalizeEmail(e))
		.filter(Boolean);

	return [...DEFAULT_ADMIN_EMAILS, ...fromEnv];
}

export function isAdminEmail(email: string | null | undefined): boolean {
	if (!email) return false;
	const normalized = normalizeEmail(email);
	return getAdminEmailAllowlist().some((allowed) => allowed === normalized);
}

/** True when email is on the admin allowlist (source of truth). */
export function userIsAdmin(options: {
	email?: string | null;
	role?: string | null;
}): boolean {
	// DB role alone must not grant admin after allowlist removal.
	return isAdminEmail(options.email);
}

/** Resolve effective app role (email allowlist overrides missing DB role). */
export function resolveEffectiveRole(
	dbRole: UserRole,
	email?: string | null,
): UserRole {
	if (userIsAdmin({ email, role: dbRole })) return 'admin';
	return dbRole === 'admin' ? 'user' : dbRole;
}

/** Persist admin role only when allowlist status changes (caller should gate). */
export async function syncAdminRoleToDatabase(
	userId: string,
	email: string | null | undefined,
): Promise<void> {
	if (!email) return;

	try {
		const admin = createAdminClient();
		const role = isAdminEmail(email) ? 'admin' : 'user';
		const { error } = await admin.from('profiles').upsert(
			{
				id: userId,
				email: email.trim(),
				role,
			},
			{ onConflict: 'id' },
		);
		if (error) {
			console.warn('[admin] sync role failed:', error.message);
		}
	} catch (err) {
		console.warn('[admin] sync role skipped:', err);
	}
}
