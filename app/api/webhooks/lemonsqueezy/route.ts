import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getLemonSqueezyWebhookSecret } from '@/lib/lemonsqueezyConfig';
import {
	LEMON_SUBSCRIPTION_EVENTS,
	parseUserIdFromWebhook,
	subscriptionRowFromWebhook,
} from '@/lib/lemonsqueezyWebhook';
import { createAdminClient } from '@/utils/supabase/admin';

export const runtime = 'nodejs';

function verifySignature(rawBody: string, signatureHeader: string | null): boolean {
	const secret = getLemonSqueezyWebhookSecret();
	const signature = signatureHeader?.trim();
	if (!secret || !signature || !rawBody) return false;

	// X-Signature is the HMAC-SHA256 digest as a hex string (see Lemon Squeezy webhook docs).
	const expected = crypto.createHmac('sha256', secret).update(rawBody).digest();
	const received = Buffer.from(signature, 'hex');

	if (expected.length === 0 || received.length === 0) return false;
	if (expected.length !== received.length) return false;

	return crypto.timingSafeEqual(expected, received);
}

export async function POST(request: NextRequest) {
	const rawBody = await request.text();
	const signature = request.headers.get('X-Signature');

	if (!verifySignature(rawBody, signature)) {
		return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
	}

	let payload: unknown;
	try {
		payload = JSON.parse(rawBody);
	} catch {
		return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
	}

	const body = payload as {
		meta?: { event_name?: string };
	};
	const eventName = body.meta?.event_name;
	if (!eventName || !LEMON_SUBSCRIPTION_EVENTS.has(eventName)) {
		return NextResponse.json({ ok: true, skipped: true });
	}

	const userId = parseUserIdFromWebhook(
		payload as Parameters<typeof parseUserIdFromWebhook>[0],
	);
	const row = subscriptionRowFromWebhook(
		payload as Parameters<typeof subscriptionRowFromWebhook>[0],
	);

	if (!userId || !row) {
		console.warn('[lemonsqueezy webhook] missing user_id or subscription data', {
			eventName,
		});
		return NextResponse.json({ ok: true, warning: 'no_user_or_subscription' });
	}

	try {
		const admin = createAdminClient();
		const { error } = await admin.from('user_subscriptions').upsert(
			{
				user_id: userId,
				...row,
				updated_at: new Date().toISOString(),
			},
			{ onConflict: 'user_id' },
		);

		if (error) {
			console.error('[lemonsqueezy webhook] upsert failed:', error.message);
			return NextResponse.json({ error: 'Database error' }, { status: 500 });
		}
	} catch (err) {
		console.error('[lemonsqueezy webhook]', err);
		return NextResponse.json({ error: 'Server error' }, { status: 500 });
	}

	return NextResponse.json({ ok: true });
}
