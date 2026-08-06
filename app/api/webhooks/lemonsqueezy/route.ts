import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getLemonSqueezyWebhookSecret } from '@/lib/lemonsqueezyConfig';
import {
	LEMON_SUBSCRIPTION_EVENTS,
	parseCustomerEmailFromWebhook,
	parseUserIdFromWebhook,
	subscriptionRowFromWebhook,
} from '@/lib/lemonsqueezyWebhook';
import { resolveUserIdByEmail } from '@/lib/subscriptionUserResolve';
import { createAdminClient } from '@/utils/supabase/admin';
import { notifyUserUpgradedToPro } from '@/lib/email/hooks';
import { hasAppAccess } from '@/lib/subscription';

export const runtime = 'nodejs';

function verifySignature(rawBody: string, signatureHeader: string): boolean {
	const secret = getLemonSqueezyWebhookSecret();
	if (!secret || !rawBody) return false;

	// https://docs.lemonsqueezy.com/help/webhooks/signing-requests
	const digest = Buffer.from(
		crypto.createHmac('sha256', secret).update(rawBody).digest('hex'),
		'utf8',
	);
	const signature = Buffer.from(signatureHeader.trim(), 'utf8');

	if (digest.length === 0 || signature.length === 0) return false;
	if (digest.length !== signature.length) return false;

	return crypto.timingSafeEqual(digest, signature);
}

export async function POST(request: NextRequest) {
	const rawBody = await request.text();
	const signature = request.headers.get('x-signature');

	if (!signature) {
		return NextResponse.json({ error: 'No signature' }, { status: 400 });
	}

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

	const typedPayload = payload as Parameters<typeof parseUserIdFromWebhook>[0];
	const row = subscriptionRowFromWebhook(
		payload as Parameters<typeof subscriptionRowFromWebhook>[0],
	);

	if (!row) {
		console.warn('[lemonsqueezy webhook] missing subscription data', { eventName });
		return NextResponse.json({ ok: true, warning: 'no_subscription_data' });
	}

	let userId = parseUserIdFromWebhook(typedPayload);

	try {
		const admin = createAdminClient();

		if (!userId) {
			const email = parseCustomerEmailFromWebhook(typedPayload);
			if (email) {
				userId = await resolveUserIdByEmail(admin, email);
				if (userId) {
					console.info('[lemonsqueezy webhook] resolved user via email fallback', {
						eventName,
						email,
					});
				}
			}
		}

		if (!userId) {
			console.warn('[lemonsqueezy webhook] missing user_id or subscription data', {
				eventName,
			});
			return NextResponse.json({ ok: true, warning: 'no_user_or_subscription' });
		}

		const { data: previous } = await admin
			.from('user_subscriptions')
			.select('status,trial_ends_at,current_period_end,ends_at')
			.eq('user_id', userId)
			.maybeSingle();

		const hadAccess = hasAppAccess(previous);
		const willHaveAccess = hasAppAccess({
			status: row.status,
			trial_ends_at: row.trial_ends_at ?? null,
			current_period_end: row.current_period_end ?? null,
			ends_at: row.ends_at ?? null,
		});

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

		// Only enroll Pro onboarding on a real free→paid/trialing transition.
		if (!hadAccess && willHaveAccess) {
			notifyUserUpgradedToPro(userId);
		}
	} catch (err) {
		console.error('[lemonsqueezy webhook]', err);
		return NextResponse.json({ error: 'Server error' }, { status: 500 });
	}

	return NextResponse.json({ ok: true });
}
