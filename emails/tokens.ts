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
