import 'server-only';

import { Webhook } from 'standardwebhooks';
import { sendTransactionalEmail } from '@/lib/email/send';
import { renderEmailTemplate } from '@/lib/email/templates';
import type { EmailTemplateKey } from '@/lib/email/types';

export type SupabaseAuthEmailActionType =
	| 'signup'
	| 'invite'
	| 'magiclink'
	| 'recovery'
	| 'email_change'
	| 'email'
	| 'reauthentication'
	| 'password_changed_notification'
	| 'email_changed_notification'
	| 'phone_changed_notification'
	| 'identity_linked_notification'
	| 'identity_unlinked_notification'
	| 'mfa_factor_enrolled_notification'
	| 'mfa_factor_unenrolled_notification'
	| string;

export type SupabaseSendEmailHookPayload = {
	user: {
		id: string;
		email?: string;
		new_email?: string;
		user_metadata?: Record<string, unknown>;
	};
	email_data: {
		token: string;
		token_hash: string;
		redirect_to: string;
		email_action_type: SupabaseAuthEmailActionType;
		site_url: string;
		token_new?: string;
		token_hash_new?: string;
		old_email?: string;
	};
};

function getSendEmailHookSecret(): string | null {
	const raw = process.env.SEND_EMAIL_HOOK_SECRET?.trim();
	if (!raw) return null;
	// Dashboard format: v1,whsec_<base64>
	return raw.replace(/^v1,/, '');
}

export function verifySupabaseSendEmailHook(
	payload: string,
	headers: {
		id: string;
		timestamp: string;
		signature: string;
	},
): SupabaseSendEmailHookPayload {
	const secret = getSendEmailHookSecret();
	if (!secret) {
		throw new Error('SEND_EMAIL_HOOK_SECRET is not configured');
	}

	const wh = new Webhook(secret);
	const verified = wh.verify(payload, {
		'webhook-id': headers.id,
		'webhook-timestamp': headers.timestamp,
		'webhook-signature': headers.signature,
	}) as SupabaseSendEmailHookPayload;

	return verified;
}

function getSupabaseApiUrl(): string {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	if (!url) {
		throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured');
	}
	return url.replace(/\/+$/, '');
}

function buildVerifyUrl(options: {
	tokenHash: string;
	type: string;
	redirectTo: string;
}): string {
	const url = new URL(`${getSupabaseApiUrl()}/auth/v1/verify`);
	url.searchParams.set('token', options.tokenHash);
	url.searchParams.set('type', options.type);
	if (options.redirectTo) {
		url.searchParams.set('redirect_to', options.redirectTo);
	}
	return url.toString();
}

function firstNameFromUser(user: SupabaseSendEmailHookPayload['user']): string {
	const meta = user.user_metadata ?? {};
	const first =
		String(meta.first_name ?? '').trim() ||
		String(meta.full_name ?? meta.name ?? '')
			.trim()
			.split(/\s+/)[0] ||
		'';
	return first || 'there';
}

function templateKeyForAction(
	action: SupabaseAuthEmailActionType,
): EmailTemplateKey | null {
	switch (action) {
		case 'signup':
		case 'invite':
			return 'auth.confirm_registration';
		case 'recovery':
			return 'auth.reset_password';
		case 'magiclink':
		case 'email':
		case 'reauthentication':
			return 'auth.magic_link';
		case 'email_change':
			return 'auth.email_change';
		default:
			return null;
	}
}

async function sendAuthTemplate(options: {
	to: string;
	userId: string;
	templateKey: EmailTemplateKey;
	actionUrl: string;
	firstName: string;
	actionType: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
	const rendered = renderEmailTemplate(options.templateKey, {
		firstName: options.firstName,
		actionUrl: options.actionUrl,
		expiresIn: '1 hour',
		userId: options.userId,
	});

	return sendTransactionalEmail({
		to: options.to,
		subject: rendered.subject,
		react: rendered.react,
		userId: options.userId,
		emailKey: options.templateKey,
		tags: [
			{ name: 'email_key', value: options.templateKey.replace(/\./g, '_') },
			{ name: 'auth_action', value: options.actionType },
		],
		metadata: { source: 'supabase_send_email_hook' },
	});
}

/**
 * Send Krona React Email auth templates for a verified Supabase Send Email hook payload.
 */
export async function handleSupabaseSendEmailHook(
	payload: SupabaseSendEmailHookPayload,
): Promise<{ ok: true; sent: number } | { ok: false; error: string }> {
	const { user, email_data: emailData } = payload;
	const action = emailData.email_action_type;
	const firstName = firstNameFromUser(user);
	const redirectTo = emailData.redirect_to || '';

	// Security notification types — simple branded text until dedicated templates exist.
	if (action.endsWith('_notification')) {
		const to = user.email?.trim();
		if (!to) return { ok: false, error: 'missing_email' };
		const result = await sendTransactionalEmail({
			to,
			subject: 'Krona account security update',
			text: [
				`Hi ${firstName},`,
				'',
				`This is a security notice about your Krona account (${action.replace(/_/g, ' ')}).`,
				'',
				'If you did not make this change, contact hello@getkrona.app right away.',
				'',
				'— Krona',
			].join('\n'),
			userId: user.id,
			emailKey: `auth.${action}`,
			metadata: { source: 'supabase_send_email_hook' },
		});
		if (!result.ok) return result;
		return { ok: true, sent: 1 };
	}

	if (action === 'email_change') {
		const templateKey = 'auth.email_change' as const;
		let sent = 0;

		const hasSecureChange = Boolean(
			emailData.token_hash_new?.trim() && emailData.token_hash?.trim(),
		);

		if (hasSecureChange) {
			// token_hash_new → current email; token_hash → new email (Supabase naming quirk)
			const currentEmail = user.email?.trim();
			const newEmail = user.new_email?.trim();

			if (currentEmail && emailData.token_hash_new) {
				const actionUrl = buildVerifyUrl({
					tokenHash: emailData.token_hash_new,
					type: 'email_change',
					redirectTo,
				});
				const result = await sendAuthTemplate({
					to: currentEmail,
					userId: user.id,
					templateKey,
					actionUrl,
					firstName,
					actionType: action,
				});
				if (!result.ok) return result;
				sent += 1;
			}

			if (newEmail && emailData.token_hash) {
				const actionUrl = buildVerifyUrl({
					tokenHash: emailData.token_hash,
					type: 'email_change',
					redirectTo,
				});
				const result = await sendAuthTemplate({
					to: newEmail,
					userId: user.id,
					templateKey,
					actionUrl,
					firstName,
					actionType: action,
				});
				if (!result.ok) return result;
				sent += 1;
			}

			return sent > 0
				? { ok: true, sent }
				: { ok: false, error: 'missing_email_change_recipients' };
		}

		const to = user.new_email?.trim() || user.email?.trim();
		if (!to || !emailData.token_hash) {
			return { ok: false, error: 'missing_email_change_fields' };
		}
		const actionUrl = buildVerifyUrl({
			tokenHash: emailData.token_hash,
			type: 'email_change',
			redirectTo,
		});
		const result = await sendAuthTemplate({
			to,
			userId: user.id,
			templateKey,
			actionUrl,
			firstName,
			actionType: action,
		});
		if (!result.ok) return result;
		return { ok: true, sent: 1 };
	}

	const templateKey = templateKeyForAction(action);
	if (!templateKey) {
		console.warn('[auth.send-email-hook] unhandled action type:', action);
		return { ok: false, error: `unhandled_action:${action}` };
	}

	const to = user.email?.trim();
	if (!to) return { ok: false, error: 'missing_email' };

	const verifyType =
		action === 'invite'
			? 'invite'
			: action === 'signup'
				? 'signup'
				: action === 'recovery'
					? 'recovery'
					: action === 'magiclink' || action === 'email'
						? 'magiclink'
						: action;

	const actionUrl = buildVerifyUrl({
		tokenHash: emailData.token_hash,
		type: verifyType,
		redirectTo,
	});

	const result = await sendAuthTemplate({
		to,
		userId: user.id,
		templateKey,
		actionUrl,
		firstName,
		actionType: action,
	});
	if (!result.ok) return result;
	return { ok: true, sent: 1 };
}
