import { Resend } from 'resend';
import {
	getFeedbackToEmail,
	getResendApiKey,
	getResendFromEmail,
	getResendReplyTo,
	KRONA_SYSTEM_FROM_EMAIL,
} from '@/lib/resendConfig';

export type SendNewUserSignupEmailInput = {
	userId: string;
	email: string | null | undefined;
	name: string;
	method: 'email' | 'oauth';
};

export async function sendNewUserSignupEmail(
	input: SendNewUserSignupEmailInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
	const apiKey = getResendApiKey();
	const from = getResendFromEmail() || KRONA_SYSTEM_FROM_EMAIL;

	if (!apiKey) {
		return {
			ok: false,
			error: 'Resend is not configured. Set RESEND_API_KEY.',
		};
	}

	const resend = new Resend(apiKey);
	const to = getFeedbackToEmail();
	const emailLine = input.email?.trim() || 'No email on file';
	const nameLine = input.name.trim() || 'Unknown';
	const methodLabel = input.method === 'oauth' ? 'Google / OAuth' : 'Email & password';
	const subject = `New Krona signup: ${nameLine}`;
	const text = [
		'A new user created a Krona account.',
		'',
		`Name: ${nameLine}`,
		`Email: ${emailLine}`,
		`Sign-up method: ${methodLabel}`,
		`User ID: ${input.userId}`,
		`Time: ${new Date().toISOString()}`,
	].join('\n');

	const { error } = await resend.emails.send({
		from,
		to: [to],
		// Keep Reply-To as the new user so you can answer them; From stays Krona.
		replyTo: input.email?.trim() || getResendReplyTo(),
		subject,
		text,
	});

	if (error) {
		console.error('[signup-notify] Resend failed:', error.message);
		return { ok: false, error: error.message };
	}

	return { ok: true };
}

/** Prefer awaiting this in request handlers so serverless runtimes do not freeze mid-send. */
export async function notifyNewUserSignup(
	input: SendNewUserSignupEmailInput,
): Promise<void> {
	const result = await sendNewUserSignupEmail(input);
	if (!result.ok) {
		console.warn('[signup-notify] skipped or failed:', result.error);
	}
}
