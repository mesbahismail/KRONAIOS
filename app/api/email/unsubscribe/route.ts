import { NextRequest, NextResponse } from 'next/server';
import { updateEmailPreferences } from '@/lib/email/preferences';
import { verifyEmailPreferenceToken } from '@/lib/email/unsubscribe';
import { getAppBaseUrl } from '@/lib/email/config';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';

export const runtime = 'nodejs';

async function unsubscribeFromToken(token: string): Promise<boolean> {
	const verified = verifyEmailPreferenceToken(token);
	if (!verified) return false;
	await updateEmailPreferences(verified.userId, { unsubscribeAll: true });
	return true;
}

export async function GET(request: NextRequest) {
	const rate = checkRateLimit(`email-unsub:${clientIpFromRequest(request)}`, {
		limit: 30,
		windowMs: 60_000,
	});
	if (!rate.allowed) {
		return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
	}

	const token = request.nextUrl.searchParams.get('token');
	if (!token) {
		return NextResponse.redirect(`${getAppBaseUrl()}/email-preferences`);
	}

	const ok = await unsubscribeFromToken(token);
	const dest = new URL(`${getAppBaseUrl()}/email-preferences`);
	dest.searchParams.set('token', token);
	dest.searchParams.set('unsubscribed', ok ? '1' : '0');
	return NextResponse.redirect(dest.toString());
}

export async function POST(request: NextRequest) {
	const rate = checkRateLimit(`email-unsub:${clientIpFromRequest(request)}`, {
		limit: 30,
		windowMs: 60_000,
	});
	if (!rate.allowed) {
		return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
	}

	const contentType = request.headers.get('content-type') || '';
	let token: string | null = request.nextUrl.searchParams.get('token');

	if (!token && contentType.includes('application/json')) {
		const body = (await request.json().catch(() => null)) as {
			token?: string;
		} | null;
		token = body?.token ?? null;
	} else if (!token && contentType.includes('application/x-www-form-urlencoded')) {
		const form = await request.formData();
		token = String(form.get('token') || '');
	}

	if (!token) {
		return NextResponse.json({ error: 'Missing token' }, { status: 400 });
	}

	const ok = await unsubscribeFromToken(token);
	if (!ok) {
		return NextResponse.json({ error: 'Invalid token' }, { status: 400 });
	}
	return NextResponse.json({ ok: true });
}
