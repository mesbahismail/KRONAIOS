import { Resend } from 'resend';
import {
	getFeedbackToEmail,
	getResendApiKey,
	getResendFromEmail,
} from '@/lib/resendConfig';

export type SendFeedbackEmailInput = {
	message: string;
	userId: string;
	userEmail: string | null | undefined;
	userName: string;
	payingStatus: 'Paying' | 'Not paying';
	subscriptionStatus: string;
	feedbackId: string;
};

export async function sendFeedbackEmail(
	input: SendFeedbackEmailInput,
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
	const subject = `Krona feedback from ${input.userName}`;
	const text = [
		'New feedback submitted in Krona.',
		'',
		`Name: ${input.userName}`,
		`Email: ${emailLine}`,
		`Paying: ${input.payingStatus}`,
		`Subscription: ${input.subscriptionStatus}`,
		`User ID: ${input.userId}`,
		`Feedback ID: ${input.feedbackId}`,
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
		console.error('[feedback] Resend failed:', error.message);
		return { ok: false, error: error.message };
	}

	return { ok: true };
}
