import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/utils/supabase/admin';
import type { EmailPreferences } from '@/lib/email/types';

const DEFAULT_PREFS = {
	marketing_enabled: true,
	product_updates_enabled: true,
	onboarding_enabled: true,
	pro_offers_enabled: true,
	unsubscribed_at: null as string | null,
	suppressed_at: null as string | null,
	suppression_reason: null as string | null,
};

function prefsFromMarketingOptIn(optedIn: boolean) {
	const now = new Date().toISOString();
	return {
		marketing_enabled: optedIn,
		product_updates_enabled: optedIn,
		onboarding_enabled: optedIn,
		pro_offers_enabled: optedIn,
		unsubscribed_at: optedIn ? null : now,
		suppressed_at: null as string | null,
		suppression_reason: null as string | null,
	};
}

/**
 * Persist email/password signup marketing consent.
 * When opted out, marketing sequences (onboarding tips, Pro offers, product updates) stay off.
 */
export async function setSignupMarketingConsent(
	userId: string,
	optedIn: boolean,
): Promise<void> {
	const admin = createAdminClient();
	const { error } = await admin.from('email_preferences').upsert(
		{
			user_id: userId,
			...prefsFromMarketingOptIn(optedIn),
			updated_at: new Date().toISOString(),
		},
		{ onConflict: 'user_id' },
	);
	if (error) {
		console.error('[email.preferences] signup consent failed:', error.message);
		throw error;
	}
}

async function marketingOptInFromUserMetadata(
	userId: string,
	client: SupabaseClient,
): Promise<boolean | null> {
	try {
		const { data, error } = await client.auth.admin.getUserById(userId);
		if (error || !data.user) return null;
		const raw = data.user.user_metadata?.marketing_emails;
		if (typeof raw === 'boolean') return raw;
		return null;
	} catch {
		return null;
	}
}

export async function ensureEmailPreferences(
	userId: string,
	client?: SupabaseClient,
): Promise<EmailPreferences> {
	const admin = client ?? createAdminClient();
	const existing = await getEmailPreferences(userId, admin);
	if (existing) return existing;

	const metaOptIn = await marketingOptInFromUserMetadata(userId, admin);
	const seed =
		metaOptIn === null ? DEFAULT_PREFS : prefsFromMarketingOptIn(metaOptIn);

	const { error } = await admin.from('email_preferences').insert({
		user_id: userId,
		...seed,
		updated_at: new Date().toISOString(),
	});

	if (error && error.code !== '23505') {
		throw error;
	}

	const row = await getEmailPreferences(userId, admin);
	if (!row) {
		throw new Error('Failed to load email preferences');
	}
	return row;
}

export async function getEmailPreferences(
	userId: string,
	client?: SupabaseClient,
): Promise<EmailPreferences | null> {
	const admin = client ?? createAdminClient();
	const { data, error } = await admin
		.from('email_preferences')
		.select('*')
		.eq('user_id', userId)
		.maybeSingle();
	if (error) {
		console.error('[email.preferences] get failed:', error.message);
		return null;
	}
	return (data as EmailPreferences | null) ?? null;
}

export async function updateEmailPreferences(
	userId: string,
	patch: Partial<
		Pick<
			EmailPreferences,
			| 'marketing_enabled'
			| 'product_updates_enabled'
			| 'onboarding_enabled'
			| 'pro_offers_enabled'
		>
	> & { unsubscribeAll?: boolean },
	client?: SupabaseClient,
): Promise<EmailPreferences> {
	const admin = client ?? createAdminClient();
	await ensureEmailPreferences(userId, admin);

	const next: Record<string, unknown> = {
		updated_at: new Date().toISOString(),
	};

	if (patch.unsubscribeAll) {
		next.marketing_enabled = false;
		next.product_updates_enabled = false;
		next.onboarding_enabled = false;
		next.pro_offers_enabled = false;
		next.unsubscribed_at = new Date().toISOString();
	} else {
		if (typeof patch.marketing_enabled === 'boolean') {
			next.marketing_enabled = patch.marketing_enabled;
		}
		if (typeof patch.product_updates_enabled === 'boolean') {
			next.product_updates_enabled = patch.product_updates_enabled;
		}
		if (typeof patch.onboarding_enabled === 'boolean') {
			next.onboarding_enabled = patch.onboarding_enabled;
		}
		if (typeof patch.pro_offers_enabled === 'boolean') {
			next.pro_offers_enabled = patch.pro_offers_enabled;
		}
		const allOff =
			patch.marketing_enabled === false &&
			patch.product_updates_enabled === false &&
			patch.onboarding_enabled === false &&
			patch.pro_offers_enabled === false;
		if (allOff) {
			next.unsubscribed_at = new Date().toISOString();
		} else if (
			patch.marketing_enabled === true ||
			patch.product_updates_enabled === true ||
			patch.onboarding_enabled === true ||
			patch.pro_offers_enabled === true
		) {
			next.unsubscribed_at = null;
		}
	}

	const { data, error } = await admin
		.from('email_preferences')
		.update(next)
		.eq('user_id', userId)
		.select('*')
		.single();

	if (error) throw error;
	return data as EmailPreferences;
}

export async function suppressEmailAddress(
	userId: string,
	reason: 'bounce' | 'complaint',
): Promise<void> {
	const admin = createAdminClient();
	await ensureEmailPreferences(userId, admin);
	await admin
		.from('email_preferences')
		.update({
			marketing_enabled: false,
			product_updates_enabled: false,
			onboarding_enabled: false,
			pro_offers_enabled: false,
			suppressed_at: new Date().toISOString(),
			suppression_reason: reason,
			unsubscribed_at: new Date().toISOString(),
			updated_at: new Date().toISOString(),
		})
		.eq('user_id', userId);
}

export function canSendMarketing(
	prefs: EmailPreferences | null,
	kind: 'onboarding' | 'pro_offers' | 'product_updates' | 'general',
): boolean {
	if (!prefs) return false;
	if (prefs.suppressed_at) return false;
	switch (kind) {
		case 'onboarding':
			return prefs.onboarding_enabled;
		case 'pro_offers':
			return prefs.marketing_enabled && prefs.pro_offers_enabled;
		case 'product_updates':
			return prefs.marketing_enabled && prefs.product_updates_enabled;
		case 'general':
			return prefs.marketing_enabled;
		default:
			return false;
	}
}
