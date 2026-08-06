/** Canonical Resend “From” for all Krona system mail. */
export const KRONA_SYSTEM_FROM_EMAIL = 'Krona <hello@getkrona.app>';

/** Resend API key — server-only. */
export function getResendApiKey(): string | null {
	return process.env.RESEND_API_KEY?.trim() || null;
}

/**
 * Verified sender in Resend.
 * Prefer `RESEND_FROM_EMAIL`; otherwise use hello@getkrona.app when the API key is set.
 */
export function getResendFromEmail(): string | null {
	const configured = process.env.RESEND_FROM_EMAIL?.trim();
	if (configured) return configured;
	if (process.env.RESEND_API_KEY?.trim()) {
		return KRONA_SYSTEM_FROM_EMAIL;
	}
	return null;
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
