import 'server-only';

import { getResendClient } from '@/lib/email/client';
import { getResendWebhookSecret } from '@/lib/email/config';
import { suppressEmailAddress } from '@/lib/email/preferences';
import { recordEmailEvent } from '@/lib/email/send';
import { createAdminClient } from '@/utils/supabase/admin';
import type { EmailEventType } from '@/lib/email/types';

type ResendWebhookHeaders = {
	id: string;
	timestamp: string;
	signature: string;
};

export function verifyResendWebhook(
	payload: string,
	headers: ResendWebhookHeaders,
): unknown {
	const secret = getResendWebhookSecret();
	if (!secret) {
		throw new Error('RESEND_WEBHOOK_SECRET is not configured');
	}
	const resend = getResendClient();
	if (!resend) {
		throw new Error('RESEND_API_KEY is not configured');
	}
	return resend.webhooks.verify({
		payload,
		headers,
		webhookSecret: secret,
	});
}

function mapResendEventType(type: string): EmailEventType | null {
	switch (type) {
		case 'email.sent':
			return 'sent';
		case 'email.delivered':
			return 'delivered';
		case 'email.bounced':
			return 'bounced';
		case 'email.complained':
			return 'complained';
		case 'email.opened':
			return 'opened';
		case 'email.clicked':
			return 'clicked';
		case 'email.failed':
		case 'email.delivery_delayed':
			return 'failed';
		default:
			return null;
	}
}

async function resolveUserIdFromEmail(
	email: string | undefined,
): Promise<string | null> {
	if (!email) return null;
	const admin = createAdminClient();
	const normalized = email.trim().toLowerCase();
	const { data, error } = await admin
		.from('profiles')
		.select('id')
		.ilike('email', normalized)
		.maybeSingle();
	if (!error && data?.id) return data.id as string;
	return null;
}

export async function handleResendWebhookEvent(
	event: unknown,
): Promise<{ ok: true; handled: boolean }> {
	const body = event as {
		type?: string;
		created_at?: string;
		data?: {
			email_id?: string;
			to?: string[] | string;
			from?: string;
			subject?: string;
			tags?: Array<{ name: string; value: string }> | Record<string, string>;
		};
	};

	const eventType = body.type ? mapResendEventType(body.type) : null;
	if (!eventType) {
		return { ok: true, handled: false };
	}

	const providerMessageId = body.data?.email_id ?? null;
	const toRaw = body.data?.to;
	const toEmail = Array.isArray(toRaw) ? toRaw[0] : toRaw;
	const userId = await resolveUserIdFromEmail(toEmail);

	const idempotencyKey = providerMessageId
		? `${eventType}:${providerMessageId}`
		: null;

	let emailKey: string | null = null;
	let sequenceKey: string | null = null;
	const tags = body.data?.tags;
	if (Array.isArray(tags)) {
		for (const tag of tags) {
			if (tag.name === 'email_key') emailKey = tag.value.replace(/_/g, '.');
			if (tag.name === 'sequence') sequenceKey = tag.value;
		}
	} else if (tags && typeof tags === 'object') {
		if (typeof tags.email_key === 'string') {
			emailKey = tags.email_key.replace(/_/g, '.');
		}
		if (typeof tags.sequence === 'string') sequenceKey = tags.sequence;
	}

	await recordEmailEvent({
		userId,
		emailKey,
		sequenceKey,
		providerMessageId,
		eventType,
		idempotencyKey,
		metadata: {
			to: toEmail,
			subject: body.data?.subject,
			created_at: body.created_at,
		},
	});

	if (userId && (eventType === 'bounced' || eventType === 'complained')) {
		await suppressEmailAddress(
			userId,
			eventType === 'bounced' ? 'bounce' : 'complaint',
		);
		await recordEmailEvent({
			userId,
			emailKey,
			sequenceKey,
			providerMessageId,
			eventType: 'suppressed',
			idempotencyKey: providerMessageId
				? `suppressed:${eventType}:${providerMessageId}`
				: null,
			metadata: { reason: eventType },
		});
	}

	return { ok: true, handled: true };
}
