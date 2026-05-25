import { NextResponse } from 'next/server';
import { hasAppAccess } from '@/lib/subscription';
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

	const { data: subscription, error } = await supabase
		.from('user_subscriptions')
		.select('status,trial_ends_at,current_period_end,ends_at')
		.eq('user_id', user.id)
		.maybeSingle();

	if (error) {
		return NextResponse.json(
			{ hasAccess: false, error: error.message },
			{ status: 500 },
		);
	}

	return NextResponse.json({ hasAccess: hasAppAccess(subscription) });
}
