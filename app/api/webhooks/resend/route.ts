import { NextRequest, NextResponse } from 'next/server';
import {
	handleResendWebhookEvent,
	verifyResendWebhook,
} from '@/lib/email/webhook';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
	const payload = await request.text();
	const id = request.headers.get('svix-id') || '';
	const timestamp = request.headers.get('svix-timestamp') || '';
	const signature = request.headers.get('svix-signature') || '';

	if (!id || !timestamp || !signature) {
		return NextResponse.json({ error: 'Missing signature headers' }, { status: 400 });
	}

	let event: unknown;
	try {
		event = verifyResendWebhook(payload, { id, timestamp, signature });
	} catch (err) {
		console.warn(
			'[resend webhook] verification failed:',
			err instanceof Error ? err.message : 'invalid',
		);
		return NextResponse.json({ error: 'Invalid webhook' }, { status: 400 });
	}

	try {
		const result = await handleResendWebhookEvent(event);
		return NextResponse.json({ ok: true, handled: result.handled });
	} catch (err) {
		console.error('[resend webhook] handler error:', err);
		return NextResponse.json({ error: 'Server error' }, { status: 500 });
	}
}
