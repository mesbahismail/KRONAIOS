import { NextRequest, NextResponse } from 'next/server';
import {
	enrollEligibleFreeToProUsers,
	processDueSequenceSteps,
} from '@/lib/email/sequences';
import { processPendingSignupAdminNotifications } from '@/lib/signupAdminNotify';

export const runtime = 'nodejs';

/**
 * Secure cron endpoint for local sequence runner + free-to-pro enrollment.
 * Protect with CRON_SECRET (Authorization: Bearer … or ?secret=).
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

	const due = await processDueSequenceSteps({ limit: 100 });
	const freeToPro = await enrollEligibleFreeToProUsers(25);
	const signupNotify = await processPendingSignupAdminNotifications(50);

	return NextResponse.json({
		ok: true,
		due,
		freeToProEnrolled: freeToPro,
		signupNotify,
	});
}
