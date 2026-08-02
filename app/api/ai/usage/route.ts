import { NextResponse } from 'next/server';
import { getAiUsageForUser, toAiUsageApiPayload } from '@/lib/ai/usage';
import { fetchUserAccessContextForUser, userHasAppAccess } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
	const supabase = await createClient();
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();

	if (authError || !user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	const allowed =
		userIsAdmin({ email: access.email, role: access.role }) ||
		userHasAppAccess(access);
	if (!allowed) {
		return NextResponse.json(
			{ error: 'Krona AI is a Pro feature.', code: 'premium_required' },
			{ status: 403 },
		);
	}

	const usage = await getAiUsageForUser(user.id);
	return NextResponse.json({ usage: toAiUsageApiPayload(usage) });
}
