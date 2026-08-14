import { NextRequest, NextResponse } from 'next/server';
import { processDueReminderEmails } from '@/lib/email/reminderDue';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * Secure cron: email Pro users for due reminders with email_notify enabled.
 * Authorization: Bearer CRON_SECRET only.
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
	const bearer = auth?.startsWith('Bearer ') ? auth.slice(7) : null;
	if (bearer !== secret) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const result = await processDueReminderEmails(100);
	return NextResponse.json({ ok: true, ...result });
}
