import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import { isAdminRole, type UserRole } from '@/lib/userRole';

/** Built-in admin emails (also grantable via ADMIN_EMAILS env). */
const DEFAULT_ADMIN_EMAILS = [
	'methenshe@gmail.com',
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

/** True when DB role is admin or email is on the admin allowlist. */
export function userIsAdmin(options: {
	email?: string | null;
	role?: string | null;
}): boolean {
	return isAdminRole(options.role) || isAdminEmail(options.email);
}

/** Resolve effective app role (email allowlist overrides missing DB role). */
export function resolveEffectiveRole(
	dbRole: UserRole,
	email?: string | null,
): UserRole {
	if (userIsAdmin({ email, role: dbRole })) return 'admin';
	return dbRole;
}

/** Persist admin role in profiles when email is allowlisted (idempotent). */
export async function syncAdminRoleToDatabase(
	userId: string,
	email: string | null | undefined,
): Promise<void> {
	if (!email || !isAdminEmail(email)) return;

	try {
		const admin = createAdminClient();
		const { error } = await admin.from('profiles').upsert(
			{
				id: userId,
				email: email.trim(),
				role: 'admin',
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
