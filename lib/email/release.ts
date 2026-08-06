import 'server-only';

import * as React from 'react';
import { getResendClient } from '@/lib/email/client';
import { getAppBaseUrl, isTestRecipientAllowed } from '@/lib/email/config';
import {
	canSendMarketing,
	getEmailPreferences,
} from '@/lib/email/preferences';
import { sendTransactionalEmail } from '@/lib/email/send';
import { renderEmailTemplate } from '@/lib/email/templates';
import { createAdminClient } from '@/utils/supabase/admin';
import type { ProductReleaseEmailProps } from '@/emails/releases/ProductReleaseEmail';
import { buildPreferencesUrl, buildUnsubscribeUrl } from '@/lib/email/unsubscribe';

export type ReleaseContent = {
	releaseTitle: string;
	previewText: string;
	introduction: string;
	featureImageUrl?: string;
	featureName: string;
	featureDescription: string;
	benefits: string[];
	ctaLabel: string;
	ctaUrl: string;
	secondaryFeatureName?: string;
	secondaryFeatureDescription?: string;
	releaseNotesUrl?: string;
};

export async function sendReleaseTestEmail(input: {
	to: string;
	content: ReleaseContent;
	firstName?: string;
	userId?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
	if (!isTestRecipientAllowed(input.to)) {
		return {
			ok: false,
			error: 'Recipient is not on EMAIL_TEST_RECIPIENT_ALLOWLIST.',
		};
	}

	const release: ProductReleaseEmailProps = { ...input.content };
	const rendered = renderEmailTemplate('release.product', {
		firstName: input.firstName,
		userId: input.userId,
		release,
	});

	const unsub = input.userId ? buildUnsubscribeUrl(input.userId) : null;
	const headers: Record<string, string> = {};
	if (unsub) {
		headers['List-Unsubscribe'] = `<${unsub}>`;
		headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
	}

	return sendTransactionalEmail({
		to: input.to,
		subject: `[TEST] ${rendered.subject}`,
		react: rendered.react,
		userId: input.userId,
		emailKey: 'release.product',
		headers,
		tags: [{ name: 'campaign', value: 'release_test' }],
	});
}

export type ReleaseAudience = 'product_updates' | 'all_marketing' | 'admins_only';

export async function triggerReleaseCampaign(input: {
	content: ReleaseContent;
	audience: ReleaseAudience;
	confirm: boolean;
	dryRun?: boolean;
}): Promise<
	| { ok: true; queued: number; dryRun: boolean; broadcastId?: string }
	| { ok: false; error: string }
> {
	if (!input.confirm) {
		return { ok: false, error: 'Confirmation required before sending.' };
	}

	const admin = createAdminClient();
	const resend = getResendClient();
	if (!resend) {
		return { ok: false, error: 'Resend is not configured.' };
	}

	let query = admin
		.from('email_preferences')
		.select('user_id')
		.is('suppressed_at', null)
		.eq('marketing_enabled', true)
		.eq('product_updates_enabled', true)
		.limit(5000);

	if (input.audience === 'all_marketing') {
		query = admin
			.from('email_preferences')
			.select('user_id')
			.is('suppressed_at', null)
			.eq('marketing_enabled', true)
			.limit(5000);
	}

	const { data: rows, error } = await query;
	if (error) return { ok: false, error: error.message };

	const eligible: Array<{ userId: string; email: string; firstName: string }> = [];

	for (const row of rows ?? []) {
		const userId = row.user_id as string;
		const prefs = await getEmailPreferences(userId);
		if (!canSendMarketing(prefs, 'product_updates') && input.audience !== 'all_marketing') {
			continue;
		}
		if (input.audience === 'all_marketing' && !canSendMarketing(prefs, 'general')) {
			continue;
		}

		const { data: authUser } = await admin.auth.admin.getUserById(userId);
		const email = authUser.user?.email?.trim();
		if (!email) continue;

		if (input.audience === 'admins_only') {
			const { isAdminEmail } = await import('@/lib/admin');
			if (!isAdminEmail(email)) continue;
		}

		const { data: personal } = await admin
			.from('personal')
			.select('first_name')
			.eq('user_id', userId)
			.maybeSingle();

		eligible.push({
			userId,
			email,
			firstName: personal?.first_name?.trim() || 'there',
		});
	}

	if (input.dryRun) {
		return { ok: true, queued: eligible.length, dryRun: true };
	}

	// Prefer Resend Broadcast when a segment/audience is configured; otherwise batch send.
	const segmentId = process.env.RESEND_PRODUCT_UPDATES_SEGMENT_ID?.trim();
	if (segmentId) {
		try {
			const html = await renderReleaseHtml(input.content);
			const { getEmailFrom, getEmailReplyTo } = await import(
				'@/lib/email/config'
			);
			const created = await resend.broadcasts.create({
				segmentId,
				from: getEmailFrom(),
				replyTo: getEmailReplyTo(),
				subject: input.content.releaseTitle,
				previewText: input.content.previewText,
				html,
				name: `release:${input.content.releaseTitle}`.slice(0, 80),
				send: true,
			});
			if (created.error) {
				return { ok: false, error: created.error.message };
			}
			return {
				ok: true,
				queued: eligible.length,
				dryRun: false,
				broadcastId: created.data?.id,
			};
		} catch (err) {
			console.warn(
				'[email.release] broadcast path failed, falling back to direct send:',
				err,
			);
		}
	}

	let queued = 0;
	for (const recipient of eligible) {
		const rendered = renderEmailTemplate('release.product', {
			firstName: recipient.firstName,
			userId: recipient.userId,
			release: input.content,
		});
		const unsub = buildUnsubscribeUrl(recipient.userId);
		const prefsUrl = buildPreferencesUrl(recipient.userId);
		const headers: Record<string, string> = {};
		if (unsub) {
			headers['List-Unsubscribe'] = `<${unsub}>`;
			headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
		}
		const result = await sendTransactionalEmail({
			to: recipient.email,
			subject: rendered.subject,
			react: rendered.react,
			userId: recipient.userId,
			emailKey: 'release.product',
			headers,
			tags: [{ name: 'campaign', value: 'product_release' }],
			metadata: { prefsUrl, cta: input.content.ctaUrl || getAppBaseUrl() },
		});
		if (result.ok) queued += 1;
	}

	return { ok: true, queued, dryRun: false };
}

async function renderReleaseHtml(content: ReleaseContent): Promise<string> {
	const { render } = await import('@react-email/render');
	const { ProductReleaseEmail } = await import(
		'@/emails/releases/ProductReleaseEmail'
	);
	return render(
		React.createElement(ProductReleaseEmail, {
			...content,
			firstName: 'there',
		}),
	);
}
