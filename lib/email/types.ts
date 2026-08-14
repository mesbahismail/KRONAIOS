export const EMAIL_SEQUENCE_KEYS = [
	'new_user_onboarding',
	'free_to_pro',
	'pro_onboarding',
] as const;

export type EmailSequenceKey = (typeof EMAIL_SEQUENCE_KEYS)[number];

export type EmailSequenceStatus =
	| 'active'
	| 'completed'
	| 'cancelled'
	| 'paused';

export type EmailEventType =
	| 'enrolled'
	| 'cancelled'
	| 'sent'
	| 'delivered'
	| 'bounced'
	| 'complained'
	| 'opened'
	| 'clicked'
	| 'failed'
	| 'skipped'
	| 'suppressed';

export type EmailPreferenceKey =
	| 'marketing_enabled'
	| 'product_updates_enabled'
	| 'onboarding_enabled'
	| 'pro_offers_enabled';

export type EmailPreferences = {
	user_id: string;
	marketing_enabled: boolean;
	product_updates_enabled: boolean;
	onboarding_enabled: boolean;
	pro_offers_enabled: boolean;
	unsubscribed_at: string | null;
	suppressed_at: string | null;
	suppression_reason: string | null;
	updated_at: string;
};

/** Catalog of template keys used for transactional + marketing sends. */
export const EMAIL_TEMPLATE_KEYS = [
	'auth.confirm_registration',
	'auth.reset_password',
	'auth.magic_link',
	'auth.email_change',
	'onboarding.welcome',
	'onboarding.first_project',
	'onboarding.first_focus',
	'onboarding.routines_reminders',
	'onboarding.progress',
	'conversion.upgrade_value',
	'conversion.pro_features',
	'conversion.free_reminder',
	'conversion.upgrade_final',
	'pro.welcome',
	'pro.productivity',
	'pro.insights',
	'pro.ai',
	'pro.success',
	'release.product',
	'reminders.due',
] as const;

export type EmailTemplateKey = (typeof EMAIL_TEMPLATE_KEYS)[number];
