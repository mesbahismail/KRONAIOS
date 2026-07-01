/** Resend API key — server-only. */
export function getResendApiKey(): string | null {
	return process.env.RESEND_API_KEY?.trim() || null;
}

/** Verified sender in Resend (e.g. `Krona <onboarding@resend.dev>`). */
export function getResendFromEmail(): string | null {
	const configured = process.env.RESEND_FROM_EMAIL?.trim();
	if (configured) return configured;
	// Resend sandbox sender — used when only the API key is configured locally.
	if (process.env.RESEND_API_KEY?.trim()) {
		return 'Krona <onboarding@resend.dev>';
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
