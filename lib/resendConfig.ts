/** Canonical Resend “From” for all Krona system mail. */
export const KRONA_SYSTEM_FROM_EMAIL = 'Krona <hello@getkrona.app>';

/** Canonical Reply-To for all Krona outbound mail. */
export const KRONA_SYSTEM_REPLY_TO = 'hello@getkrona.app';

/** Resend API key — server-only. */
export function getResendApiKey(): string | null {
	return process.env.RESEND_API_KEY?.trim() || null;
}

/**
 * Verified sender in Resend.
 * Prefer EMAIL_FROM, then RESEND_FROM_EMAIL; otherwise hello@getkrona.app when the API key is set.
 */
export function getResendFromEmail(): string | null {
	const configured =
		process.env.EMAIL_FROM?.trim() || process.env.RESEND_FROM_EMAIL?.trim();
	if (configured) return configured;
	if (process.env.RESEND_API_KEY?.trim()) {
		return KRONA_SYSTEM_FROM_EMAIL;
	}
	return null;
}

export function getResendReplyTo(): string {
	return (
		process.env.EMAIL_REPLY_TO?.trim() || KRONA_SYSTEM_REPLY_TO
	);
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
