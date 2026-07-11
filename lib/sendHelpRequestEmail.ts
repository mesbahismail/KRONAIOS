import { Resend } from 'resend';
import {
	getFeedbackToEmail,
	getResendApiKey,
	getResendFromEmail,
} from '@/lib/resendConfig';

export type SendHelpRequestEmailInput = {
	subject: string;
	message: string;
	userId: string;
	userEmail: string | null | undefined;
	userName: string;
};

export async function sendHelpRequestEmail(
	input: SendHelpRequestEmailInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
	const apiKey = getResendApiKey();
	const from = getResendFromEmail();

	if (!apiKey || !from) {
		return {
			ok: false,
			error:
				'Resend is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.',
		};
	}

	const resend = new Resend(apiKey);
	const to = getFeedbackToEmail();
	const emailLine = input.userEmail?.trim() || 'No email on file';
	const subject = `Krona help: ${input.subject}`;
	const text = [
		'New help request submitted in Krona.',
		'',
		`Name: ${input.userName}`,
		`Email: ${emailLine}`,
		`User ID: ${input.userId}`,
		`Subject: ${input.subject}`,
		'',
		'---',
		'',
		input.message,
	].join('\n');

	const { error } = await resend.emails.send({
		from,
		to: [to],
		replyTo: input.userEmail?.trim() || undefined,
		subject,
		text,
	});

	if (error) {
		console.error('[help] Resend failed:', error.message);
		return { ok: false, error: error.message };
	}

	return { ok: true };
}
