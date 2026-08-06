import { NextRequest, NextResponse } from 'next/server';
import { processPendingSignupAdminNotifications } from '@/lib/signupAdminNotify';

export const runtime = 'nodejs';

/**
 * Secure cron: drain signup_admin_notifications → email FEEDBACK_TO_EMAIL.
 * Authorization: Bearer CRON_SECRET (or ?secret=).
 */
export async function GET(request: NextRequest) {
	const secret = process.env.CRON_SECRET?.trim();
	if (!secret) {
		return NextResponse.json(
			{ error: 'CRON_SECRET is not configured' },
			{ status: 503 },
		);
	}

	const auth = request.headers.get('authorization');
	const querySecret = request.nextUrl.searchParams.get('secret');
	const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : null;
	if (bearer !== secret && querySecret !== secret) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const result = await processPendingSignupAdminNotifications(50);
	return NextResponse.json({ ok: true, ...result });
}

/** Optional manual/test POST with the same auth. */
export async function POST(request: NextRequest) {
	return GET(request);
}
