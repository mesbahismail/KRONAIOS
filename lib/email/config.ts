import 'server-only';

import { KRONA_SYSTEM_FROM_EMAIL } from '@/lib/resendConfig';
import { getURL } from '@/utils/helpers';
import type { EmailSequenceKey } from '@/lib/email/types';

export const EMAIL_FROM_DEFAULT = KRONA_SYSTEM_FROM_EMAIL;
export const EMAIL_REPLY_TO_DEFAULT = 'hello@getkrona.app';

/** Resend custom event names — create matching events/automations in the Resend dashboard. */
export const RESEND_LIFECYCLE_EVENTS = {
	userConfirmed: 'krona.user.confirmed',
	stillFree: 'krona.user.still_free',
	upgradedToPro: 'krona.user.upgraded_to_pro',
	becamePro: 'krona.user.became_pro',
	sequenceCancel: 'krona.sequence.cancel',
} as const;

export function getEmailFrom(): string {
	return (
		process.env.EMAIL_FROM?.trim() ||
		process.env.RESEND_FROM_EMAIL?.trim() ||
		EMAIL_FROM_DEFAULT
	);
}

export function getEmailReplyTo(): string {
	return process.env.EMAIL_REPLY_TO?.trim() || EMAIL_REPLY_TO_DEFAULT;
}

export function getAppBaseUrl(): string {
	const explicit =
		process.env.NEXT_PUBLIC_APP_URL?.trim() ||
		process.env.NEXT_PUBLIC_SITE_URL?.trim();
	if (explicit) {
		const normalized = explicit.replace(/\/+$/, '');
		return normalized.includes('http') ? normalized : `https://${normalized}`;
	}
	return getURL('').replace(/\/+$/, '') || 'https://www.getkrona.app';
}

/**
 * Test mode compresses sequence delays (days → minutes).
 * Never activates in production unless EMAIL_TEST_MODE_FORCE=true (explicit escape hatch for staging).
 */
export function isEmailTestMode(): boolean {
	const flagged = process.env.EMAIL_TEST_MODE?.trim().toLowerCase() === 'true';
	if (!flagged) return false;
	if (process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production') {
		return process.env.EMAIL_TEST_MODE_FORCE?.trim().toLowerCase() === 'true';
	}
	return true;
}

/** When true, cron processes local React Email steps even if Resend Automations are configured. */
export function shouldRunLocalSequenceRunner(): boolean {
	if (isEmailTestMode()) return true;
	return process.env.EMAIL_LOCAL_SEQUENCE_RUNNER?.trim().toLowerCase() === 'true';
}

export function getEmailTestRecipientAllowlist(): string[] {
	const raw = process.env.EMAIL_TEST_RECIPIENT_ALLOWLIST?.trim();
	if (!raw) return [];
	return raw
		.split(',')
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
}

export function isTestRecipientAllowed(email: string): boolean {
	const normalized = email.trim().toLowerCase();
	const allowlist = getEmailTestRecipientAllowlist();
	if (allowlist.length === 0) return false;
	return allowlist.includes(normalized);
}

export function getUnsubscribeSecret(): string | null {
	return (
		process.env.EMAIL_UNSUBSCRIBE_SECRET?.trim() ||
		process.env.RESEND_WEBHOOK_SECRET?.trim() ||
		null
	);
}

export function getResendWebhookSecret(): string | null {
	return process.env.RESEND_WEBHOOK_SECRET?.trim() || null;
}

export function getAutomationId(sequence: EmailSequenceKey): string | null {
	const map: Record<EmailSequenceKey, string | undefined> = {
		new_user_onboarding: process.env.RESEND_NEW_USER_AUTOMATION_ID,
		free_to_pro: process.env.RESEND_FREE_TO_PRO_AUTOMATION_ID,
		pro_onboarding: process.env.RESEND_PRO_ONBOARDING_AUTOMATION_ID,
	};
	return map[sequence]?.trim() || null;
}

/** Delay before each step, in days (production) or minutes (test mode). */
export type SequenceStepDef = {
	emailKey: string;
	delayDays: number;
	/** Skip when this behavior signal is already true. */
	skipIf?: 'has_project' | 'has_focus_session' | 'is_pro';
	requiresPreference?: 'onboarding_enabled' | 'pro_offers_enabled' | 'product_updates_enabled';
};

export const SEQUENCE_DEFINITIONS: Record<
	EmailSequenceKey,
	{ event: string; steps: SequenceStepDef[] }
> = {
	new_user_onboarding: {
		event: RESEND_LIFECYCLE_EVENTS.userConfirmed,
		steps: [
			{ emailKey: 'onboarding.welcome', delayDays: 0, requiresPreference: 'onboarding_enabled' },
			{
				emailKey: 'onboarding.first_project',
				delayDays: 1,
				skipIf: 'has_project',
				requiresPreference: 'onboarding_enabled',
			},
			{
				emailKey: 'onboarding.first_focus',
				delayDays: 3,
				skipIf: 'has_focus_session',
				requiresPreference: 'onboarding_enabled',
			},
			{
				emailKey: 'onboarding.routines_reminders',
				delayDays: 5,
				requiresPreference: 'onboarding_enabled',
			},
			{
				emailKey: 'onboarding.progress',
				delayDays: 7,
				requiresPreference: 'onboarding_enabled',
			},
		],
	},
	free_to_pro: {
		event: RESEND_LIFECYCLE_EVENTS.stillFree,
		steps: [
			{
				emailKey: 'conversion.upgrade_value',
				delayDays: 0,
				requiresPreference: 'pro_offers_enabled',
				skipIf: 'is_pro',
			},
			{
				emailKey: 'conversion.pro_features',
				delayDays: 3,
				requiresPreference: 'pro_offers_enabled',
				skipIf: 'is_pro',
			},
			{
				emailKey: 'conversion.free_reminder',
				delayDays: 7,
				requiresPreference: 'pro_offers_enabled',
				skipIf: 'is_pro',
			},
			{
				emailKey: 'conversion.upgrade_final',
				delayDays: 12,
				requiresPreference: 'pro_offers_enabled',
				skipIf: 'is_pro',
			},
		],
	},
	pro_onboarding: {
		event: RESEND_LIFECYCLE_EVENTS.upgradedToPro,
		steps: [
			{ emailKey: 'pro.welcome', delayDays: 0 },
			{ emailKey: 'pro.productivity', delayDays: 1 },
			{ emailKey: 'pro.insights', delayDays: 3 },
			{ emailKey: 'pro.ai', delayDays: 5 },
			{ emailKey: 'pro.success', delayDays: 7 },
		],
	},
};

/** Days after confirmation before free-to-pro enrollment (local/cron). */
export function getFreeToProEnrollAfterDays(): number {
	const raw = process.env.EMAIL_FREE_TO_PRO_ENROLL_AFTER_DAYS?.trim();
	const n = raw ? Number(raw) : 10;
	return Number.isFinite(n) && n >= 0 ? n : 10;
}

/** Suppress conversion if another marketing email was sent within this many hours. */
export function getMarketingSuppressionHours(): number {
	const raw = process.env.EMAIL_MARKETING_SUPPRESSION_HOURS?.trim();
	const n = raw ? Number(raw) : 48;
	return Number.isFinite(n) && n >= 0 ? n : 48;
}

export function delayMsForStep(delayDays: number): number {
	if (isEmailTestMode()) {
		// 1 day → 1 minute in test mode
		return Math.max(0, delayDays) * 60_000;
	}
	return Math.max(0, delayDays) * 24 * 60 * 60_000;
}
