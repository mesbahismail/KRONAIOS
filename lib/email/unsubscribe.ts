import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { getAppBaseUrl, getUnsubscribeSecret } from '@/lib/email/config';

type TokenPayload = {
	uid: string;
	exp: number;
	scope: 'prefs' | 'unsub';
};

function b64urlEncode(input: string | Buffer): string {
	return Buffer.from(input)
		.toString('base64')
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/g, '');
}

function b64urlDecode(input: string): Buffer {
	const padded = input.replace(/-/g, '+').replace(/_/g, '/');
	const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
	return Buffer.from(padded + pad, 'base64');
}

function sign(payloadB64: string, secret: string): string {
	return b64urlEncode(
		createHmac('sha256', secret).update(payloadB64).digest(),
	);
}

export function createEmailPreferenceToken(
	userId: string,
	options: { scope?: 'prefs' | 'unsub'; ttlSeconds?: number } = {},
): string | null {
	const secret = getUnsubscribeSecret();
	if (!secret) return null;
	const ttl = options.ttlSeconds ?? 60 * 60 * 24 * 30; // 30 days
	const payload: TokenPayload = {
		uid: userId,
		exp: Math.floor(Date.now() / 1000) + ttl,
		scope: options.scope ?? 'prefs',
	};
	const payloadB64 = b64urlEncode(JSON.stringify(payload));
	const sig = sign(payloadB64, secret);
	return `${payloadB64}.${sig}`;
}

export function verifyEmailPreferenceToken(
	token: string,
): { userId: string; scope: 'prefs' | 'unsub' } | null {
	const secret = getUnsubscribeSecret();
	if (!secret) return null;
	const [payloadB64, sig] = token.split('.');
	if (!payloadB64 || !sig) return null;
	const expected = sign(payloadB64, secret);
	try {
		const a = Buffer.from(sig);
		const b = Buffer.from(expected);
		if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
	} catch {
		return null;
	}
	try {
		const payload = JSON.parse(b64urlDecode(payloadB64).toString('utf8')) as TokenPayload;
		if (!payload?.uid || !payload.exp) return null;
		if (payload.exp < Math.floor(Date.now() / 1000)) return null;
		if (payload.scope !== 'prefs' && payload.scope !== 'unsub') return null;
		return { userId: payload.uid, scope: payload.scope };
	} catch {
		return null;
	}
}

export function buildPreferencesUrl(userId: string): string | null {
	const token = createEmailPreferenceToken(userId, { scope: 'prefs' });
	if (!token) return null;
	return `${getAppBaseUrl()}/email-preferences?token=${encodeURIComponent(token)}`;
}

export function buildUnsubscribeUrl(userId: string): string | null {
	const token = createEmailPreferenceToken(userId, { scope: 'unsub' });
	if (!token) return null;
	return `${getAppBaseUrl()}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
}
