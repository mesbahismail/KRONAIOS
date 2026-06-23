import { NextResponse } from 'next/server';
import { loadDashboardBundle } from '@/lib/dashboard/loadDashboardData';
import { createClient } from '@/utils/supabase/server';

export async function GET() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const bundle = await loadDashboardBundle(supabase, user.id);
		return NextResponse.json(bundle);
	} catch (error) {
		console.warn('[api/dashboard] load failed', error);
		return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 });
	}
}
