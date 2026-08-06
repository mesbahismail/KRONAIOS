/** Canonical Resend “From” for all Krona system mail. */
export const KRONA_SYSTEM_FROM_EMAIL = 'Krona <hello@getkrona.app>';

/** Canonical Reply-To for all Krona outbound mail. */
export const KRONA_SYSTEM_REPLY_TO = 'hello@getkrona.app';

/** Resend API key — server-only. */
export function getResendApiKey(): string | null {
	return process.env.RESEND_API_KEY?.trim() || null;
}

function isKronaSender(from: string): boolean {
	return /@getkrona\.app\s*>?\s*$/i.test(from) || /@getkrona\.app$/i.test(from);
}

/**
 * Verified sender in Resend — always Krona @ getkrona.app.
 * Ignores sandbox/dev addresses (e.g. onboarding@resend.dev) if set by mistake.
 */
export function getResendFromEmail(): string | null {
	const configured =
		process.env.EMAIL_FROM?.trim() || process.env.RESEND_FROM_EMAIL?.trim();
	if (configured && isKronaSender(configured)) {
		return configured;
	}
	if (process.env.RESEND_API_KEY?.trim()) {
		return KRONA_SYSTEM_FROM_EMAIL;
	}
	return null;
}

export function getResendReplyTo(): string {
	const configured = process.env.EMAIL_REPLY_TO?.trim();
	if (configured && /@getkrona\.app$/i.test(configured)) {
		return configured;
	}
	return KRONA_SYSTEM_REPLY_TO;
}

/** Inbox that receives in-app feedback submissions. */
export function getFeedbackToEmail(): string {
	return (
		process.env.FEEDBACK_TO_EMAIL?.trim() || 'mesbahismailone@gmail.com'
	);
}

export function isResendConfigured(): boolean {
	return Boolean(getResendApiKey() && getResendFromEmail());
}
