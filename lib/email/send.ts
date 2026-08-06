import 'server-only';

import type { ReactElement } from 'react';
import { createAdminClient } from '@/utils/supabase/admin';
import { getResendClient } from '@/lib/email/client';
import {
	getEmailFrom,
	getEmailReplyTo,
} from '@/lib/email/config';
import type { EmailEventType } from '@/lib/email/types';

export type SendTransactionalEmailInput = {
	to: string | string[];
	subject: string;
	react?: ReactElement;
	html?: string;
	text?: string;
	replyTo?: string;
	headers?: Record<string, string>;
	tags?: { name: string; value: string }[];
	/** For event logging */
	userId?: string | null;
	emailKey?: string;
	sequenceKey?: string | null;
	metadata?: Record<string, unknown>;
};

export async function recordEmailEvent(input: {
	userId?: string | null;
	emailKey?: string | null;
	sequenceKey?: string | null;
	providerMessageId?: string | null;
	eventType: EmailEventType;
	idempotencyKey?: string | null;
	metadata?: Record<string, unknown>;
}): Promise<void> {
	try {
		const admin = createAdminClient();
		const { error } = await admin.from('email_events').insert({
			user_id: input.userId ?? null,
			email_key: input.emailKey ?? null,
			sequence_key: input.sequenceKey ?? null,
			provider_message_id: input.providerMessageId ?? null,
			event_type: input.eventType,
			idempotency_key: input.idempotencyKey ?? null,
			metadata: input.metadata ?? {},
			occurred_at: new Date().toISOString(),
		});
		if (error) {
			// Unique idempotency collision is expected on webhook retries
			if (error.code === '23505') return;
			console.error('[email.events] insert failed:', error.message);
		}
	} catch (err) {
		console.error('[email.events] insert error:', err);
	}
}

export async function sendTransactionalEmail(
	input: SendTransactionalEmailInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
	const resend = getResendClient();
	const from = getEmailFrom();
	if (!resend || !from) {
		return {
			ok: false,
			error: 'Resend is not configured. Set RESEND_API_KEY and EMAIL_FROM / RESEND_FROM_EMAIL.',
		};
	}

	const to = Array.isArray(input.to) ? input.to : [input.to];
	if (to.length === 0) {
		return { ok: false, error: 'Missing recipient' };
	}

	if (!input.react && !input.html && !input.text) {
		return { ok: false, error: 'Missing email body' };
	}

	try {
		const { data, error } = await resend.emails.send({
			from,
			to,
			subject: input.subject,
			react: input.react,
			html: input.html,
			text: input.text,
			replyTo: input.replyTo ?? getEmailReplyTo(),
			headers: input.headers,
			tags: input.tags,
		});

		if (error) {
			console.error('[email.send] Resend failed:', error.message);
			await recordEmailEvent({
				userId: input.userId,
				emailKey: input.emailKey,
				sequenceKey: input.sequenceKey,
				eventType: 'failed',
				metadata: { ...input.metadata, error: error.message },
			});
			return { ok: false, error: error.message };
		}

		const id = data?.id ?? 'unknown';
		await recordEmailEvent({
			userId: input.userId,
			emailKey: input.emailKey,
			sequenceKey: input.sequenceKey,
			providerMessageId: id,
			eventType: 'sent',
			idempotencyKey: id !== 'unknown' ? `sent:${id}` : null,
			metadata: input.metadata,
		});

		return { ok: true, id };
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Unknown send error';
		console.error('[email.send]', message);
		return { ok: false, error: message };
	}
}
