import { NextResponse } from 'next/server';

import { isKronaOfficeOwner } from '@/lib/kronaOffice';
import { loadOfficeMetrics } from '@/lib/officeMetrics';
import { createClient } from '@/utils/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireOfficeOwner() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
	}
	if (!isKronaOfficeOwner(user.email)) {
		return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
	}
	return { user };
}

export async function GET() {
	const auth = await requireOfficeOwner();
	if ('error' in auth && auth.error) return auth.error;

	try {
		const metrics = await loadOfficeMetrics();
		return NextResponse.json(metrics);
	} catch (err) {
		console.error('[office/metrics]', err);
		return NextResponse.json(
			{ error: 'Could not load office metrics.' },
			{ status: 500 },
		);
	}
}
