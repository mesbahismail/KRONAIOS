import { NextResponse } from 'next/server';
import { fetchUserAccessContext, userHasAppAccess } from '@/lib/access';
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

	const access = await fetchUserAccessContext(supabase, user.id);

	return NextResponse.json({
		hasAccess: userHasAppAccess(access),
		role: access.role,
	});
}
