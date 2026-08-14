/** Email-safe design tokens derived from Krona product/marketing UI. */

export const emailTokens = {
	brandName: 'Krona',
	fromDisplay: 'Krona',
	fromAddress: 'hello@getkrona.app',
	replyTo: 'hello@getkrona.app',
	siteUrl: 'https://www.getkrona.app',
	supportEmail: 'hello@getkrona.app',
	logoUrl: 'https://www.getkrona.app/logo-light.svg',
	logoDarkUrl: 'https://www.getkrona.app/logo-dark.svg',
	width: 600,
	socialLinks: [
		{
			href: 'https://x.com/mesbahlab',
			label: 'X',
			icon: 'x' as const,
		},
		{
			href: 'https://www.instagram.com/thekronaapp/',
			label: 'Instagram',
			icon: 'instagram' as const,
		},
		{
			href: 'https://www.youtube.com/@kronaapp',
			label: 'YouTube',
			icon: 'youtube' as const,
		},
		{
			href: 'https://www.facebook.com/profile.php?id=61592421406712',
			label: 'Facebook',
			icon: 'facebook' as const,
		},
	] as const,
	legalLinks: [
		{ href: 'https://www.getkrona.app/terms', label: 'Terms of Service' },
		{ href: 'https://www.getkrona.app/privacy', label: 'Privacy Policy' },
	] as const,
	colors: {
		background: '#eef1fb',
		surface: '#ffffff',
		text: '#1a102e',
		textMuted: 'rgba(26, 16, 46, 0.68)',
		border: 'rgba(26, 16, 46, 0.12)',
		accent: '#495dfd',
		accentSoft: 'rgba(73, 93, 253, 0.12)',
		buttonText: '#ffffff',
		footer: 'rgba(26, 16, 46, 0.55)',
		cardBg: '#f7f8fd',
		socialBg: 'rgba(255, 255, 255, 0.64)',
		socialIcon: '#5c5670',
	},
	/** Matches `--krona-accent-gradient` (Outlook falls back to `colors.accent`). */
	buttonGradient:
		'linear-gradient(45deg, #6320de 0%, #534fff 34%, #15a1f1 68%, #00bdd3 100%)',
	/** Checkout / subscribe landing used in CTAs. */
	subscribeUrl: 'https://www.getkrona.app/subscribe',
	/** Display pricing — keep in sync with `lib/billingPlans.ts`. */
	pricing: {
		monthly: '$16/month',
		yearly: '$134/year',
		yearlyBadge: '30% less than monthly',
		yearlyPitch:
			'Yearly is $134, which works out to $11.17 a month — about 30% less than paying monthly.',
		yearlyPerMonth: '$11.17/month billed yearly',
	},
	fonts: {
		sans: "Poppins, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
	},
	radius: {
		card: '16px',
		button: '999px',
		chip: '12px',
	},
} as const;

export type EmailTokens = typeof emailTokens;

/** Files in `public/email/media/` — use via `emailMediaUrl(...)`. */
export const emailMediaFiles = {
	aiAssistant: 'ai-assistant.jpg',
	balance: 'Balance.jpg',
	challenges: 'Challenges.jpg',
	performance: 'Performance.jpg',
	reminders: 'Reminders.jpg',
	responsive01: 'responsive-01.jpg',
	responsive02: 'responsive-02.jpg',
	routine: 'Routine.jpg',
	time: 'Time.jpg',
	timer: 'Timer.jpg',
} as const;

export type EmailMediaKey = keyof typeof emailMediaFiles;

/**
 * Preview (`npm run email:dev`) serves `emails/static` at `/static`.
 * Sent emails use absolute URLs under `/email/media` on the app host.
 */
function emailMediaBaseUrl(): string {
	if (process.env.EMAIL_PREVIEW === '1') {
		return '/static/media';
	}
	const appUrl = (
		process.env.NEXT_PUBLIC_APP_URL?.trim() ||
		emailTokens.siteUrl
	).replace(/\/$/, '');
	return `${appUrl}/email/media`;
}

export function emailMediaUrl(key: EmailMediaKey): string {
	return `${emailMediaBaseUrl()}/${emailMediaFiles[key]}`;
}

/**
 * Default header image per lifecycle / auth template.
 * Keep in sync with `public/email/media/`.
 */
export const emailHeaderByTemplate = {
	'auth.confirm_registration': 'responsive01',
	'auth.magic_link': 'responsive02',
	'auth.reset_password': 'balance',
	'auth.email_change': 'balance',
	'onboarding.welcome': 'responsive01',
	'onboarding.first_project': 'time',
	'onboarding.first_focus': 'timer',
	'onboarding.routines_reminders': 'routine',
	'onboarding.progress': 'performance',
	'conversion.upgrade_value': 'responsive02',
	'conversion.pro_features': 'challenges',
	'conversion.free_reminder': 'time',
	'conversion.upgrade_final': 'balance',
	'pro.welcome': 'responsive02',
	'pro.productivity': 'timer',
	'pro.insights': 'performance',
	'pro.ai': 'aiAssistant',
	'pro.success': 'challenges',
	'release.product': 'responsive02',
	'reminders.due': 'reminders',
} as const satisfies Record<string, EmailMediaKey>;

export function emailHeaderUrl(
	templateKey: keyof typeof emailHeaderByTemplate,
): string {
	return emailMediaUrl(emailHeaderByTemplate[templateKey]);
}
