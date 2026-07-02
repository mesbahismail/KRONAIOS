import { NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { attachRefreshedAccessCache } from '@/lib/accessCacheResponse';
import { isLemonSqueezyApiConfigured } from '@/lib/lemonsqueezyConfig';
import { syncSubscriptionFromLemonSqueezy } from '@/lib/lemonsqueezySync';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

/** After checkout: pull subscription from Lemon Squeezy if webhook has not run yet. */
export async function POST() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ hasAccess: false }, { status: 401 });
	}

	const access = await fetchUserAccessContextForUser(supabase, user);

	if (userIsAdmin({ email: access.email, role: access.role })) {
		const response = NextResponse.json({
			hasAccess: true,
			role: 'admin',
			admin: true,
			synced: false,
			syncConfigured: isLemonSqueezyApiConfigured(),
		});
		await attachRefreshedAccessCache(response, user.id, access);
		return response;
	}

	let synced = false;
	if (user.email) {
		try {
			synced = await syncSubscriptionFromLemonSqueezy(user.id, user.email);
		} catch (err) {
			console.error('[subscription/sync]', err);
		}
	}

	const refreshed = await fetchUserAccessContextForUser(supabase, user);
	const hasAccess = userHasAppAccess(refreshed);

	const response = NextResponse.json({
		hasAccess,
		role: refreshed.role,
		synced,
		syncConfigured: isLemonSqueezyApiConfigured(),
	});
	await attachRefreshedAccessCache(response, user.id, refreshed);
	return response;
}
