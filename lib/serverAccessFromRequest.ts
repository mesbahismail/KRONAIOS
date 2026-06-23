import { headers } from 'next/headers';
import type { UserAccessContext } from '@/lib/access';
import { userHasAppAccess } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';

export type RequestAccessFlags = {
	hasAccess: boolean;
	isAdmin: boolean;
	profileComplete: boolean;
	fromCache: boolean;
};

/** Read access flags forwarded by middleware (avoids duplicate DB round-trips). */
export async function readRequestAccessFlags(): Promise<RequestAccessFlags | null> {
	const headerStore = await headers();
	const raw = headerStore.get('x-krona-access');
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as RequestAccessFlags;
		if (
			typeof parsed.hasAccess !== 'boolean' ||
			typeof parsed.isAdmin !== 'boolean' ||
			typeof parsed.profileComplete !== 'boolean'
		) {
			return null;
		}
		return { ...parsed, fromCache: true };
	} catch {
		return null;
	}
}

export function accessFlagsFromContext(access: UserAccessContext): RequestAccessFlags {
	const isAdmin = userIsAdmin({ email: access.email, role: access.role });
	return {
		hasAccess: userHasAppAccess(access),
		isAdmin,
		profileComplete: false,
		fromCache: false,
	};
}
