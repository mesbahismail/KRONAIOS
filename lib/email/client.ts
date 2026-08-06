import 'server-only';

import { Resend } from 'resend';
import { getResendApiKey } from '@/lib/resendConfig';

let cached: Resend | null = null;

export function getResendClient(): Resend | null {
	const apiKey = getResendApiKey();
	if (!apiKey) return null;
	if (!cached) cached = new Resend(apiKey);
	return cached;
}

export function requireResendClient(): Resend {
	const client = getResendClient();
	if (!client) {
		throw new Error('Resend is not configured. Set RESEND_API_KEY.');
	}
	return client;
}
