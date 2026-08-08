import { NextRequest, NextResponse } from 'next/server';
import {
	listUntrackedPurchaseEvents,
	markPurchaseEventsClientTracked,
} from '@/lib/purchaseTracking';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';

export const dynamic = 'force-dynamic';

/** Pending Lemon purchases for the signed-in user (GA4 purchase not yet fired). */
export async function GET() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const admin = createAdminClient();
	const purchases = await listUntrackedPurchaseEvents(admin, user.id);

	return NextResponse.json({
		purchases: purchases.map((row) => ({
			transactionId: row.lemon_order_id,
			value: row.value,
			currency: row.currency,
			itemId: row.item_id,
			itemName: row.item_name,
		})),
	});
}

/** Mark Lemon order ids as client-tracked after gtag purchase fires. */
export async function POST(request: NextRequest) {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const body = (await request.json().catch(() => null)) as {
		transactionIds?: unknown;
	} | null;

	const transactionIds = Array.isArray(body?.transactionIds)
		? body.transactionIds.filter((id): id is string => typeof id === 'string')
		: [];

	const admin = createAdminClient();
	await markPurchaseEventsClientTracked(admin, user.id, transactionIds);

	return NextResponse.json({ ok: true });
}
