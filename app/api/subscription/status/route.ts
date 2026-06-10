import { NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { getAccessBlockReason } from '@/lib/subscription';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ hasAccess: false }, { status: 401 });
	}

	const access = await fetchUserAccessContextForUser(supabase, user);

	const blockReason = getAccessBlockReason(access.subscription);

	return NextResponse.json({
		hasAccess: userHasAppAccess(access),
		role: access.role,
		admin: userIsAdmin({ email: access.email, role: access.role }),
		blockReason: blockReason === 'none' ? null : blockReason,
	});
}
