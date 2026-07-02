import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import type { UserAccessContext } from '@/lib/access';
import { userHasAppAccess } from '@/lib/access';
import {
	applyAccessCacheToResponse,
	PROFILE_COMPLETE_COOKIE,
	readProfileCompleteCookie,
} from '@/lib/middlewareAccessCache';

async function profileCompleteForUser(userId: string): Promise<boolean> {
	const cookieStore = await cookies();
	return readProfileCompleteCookie(
		cookieStore.get(PROFILE_COMPLETE_COOKIE)?.value,
		userId,
	);
}

/** Refresh the middleware access cache after subscription sync or status checks. */
export async function attachRefreshedAccessCache(
	response: NextResponse,
	userId: string,
	access: UserAccessContext,
	profileComplete?: boolean,
) {
	applyAccessCacheToResponse(response, userId, {
		hasAccess: userHasAppAccess(access),
		isAdmin: userIsAdmin({ email: access.email, role: access.role }),
		profileComplete: profileComplete ?? (await profileCompleteForUser(userId)),
	});
}
