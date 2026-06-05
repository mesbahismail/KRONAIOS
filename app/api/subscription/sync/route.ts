import { NextResponse } from 'next/server';
import { fetchUserAccessContext, userHasAppAccess } from '@/lib/access';
import { syncSubscriptionFromLemonSqueezy } from '@/lib/lemonsqueezySync';
import { isAdminRole } from '@/lib/userRole';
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

	const access = await fetchUserAccessContext(supabase, user.id);

	if (isAdminRole(access.role)) {
		return NextResponse.json({
			hasAccess: true,
			role: access.role,
		});
	}

	if (user.email) {
		try {
			await syncSubscriptionFromLemonSqueezy(user.id, user.email);
		} catch (err) {
			console.error('[subscription/sync]', err);
		}
	}

	const refreshed = await fetchUserAccessContext(supabase, user.id);

	return NextResponse.json({
		hasAccess: userHasAppAccess(refreshed),
		role: refreshed.role,
	});
}
