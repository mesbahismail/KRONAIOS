import { NextResponse } from 'next/server';
import { fetchFeedbackUserContext } from '@/lib/feedbackUserContext';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { isResendConfigured } from '@/lib/resendConfig';
import { sendHelpRequestEmail } from '@/lib/sendHelpRequestEmail';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

type HelpBody = {
	subject?: unknown;
	message?: unknown;
};

export async function POST(request: Request) {
	if (!isResendConfigured()) {
		return NextResponse.json(
			{
				error:
					'Help email is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.',
			},
			{ status: 503 },
		);
	}

	const supabase = await createClient();
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();

	if (authError || !user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const rate = checkRateLimit(`help:${user.id}:${clientIpFromRequest(request)}`, {
		limit: 10,
		windowMs: 60 * 60 * 1000,
	});
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many help requests. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
		);
	}

	let body: HelpBody;
	try {
		body = (await request.json()) as HelpBody;
	} catch {
		return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
	}

	const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
	const message = typeof body.message === 'string' ? body.message.trim() : '';

	if (!subject) {
		return NextResponse.json({ error: 'Subject is required' }, { status: 400 });
	}
	if (subject.length > 200) {
		return NextResponse.json({ error: 'Subject is too long' }, { status: 400 });
	}
	if (!message) {
		return NextResponse.json({ error: 'Message is required' }, { status: 400 });
	}
	if (message.length > 5000) {
		return NextResponse.json({ error: 'Message is too long' }, { status: 400 });
	}

	const helpUser = await fetchFeedbackUserContext(supabase, user);
	const emailResult = await sendHelpRequestEmail({
		subject,
		message,
		userId: user.id,
		userEmail: user.email,
		userName: helpUser.userName,
	});

	if (!emailResult.ok) {
		return NextResponse.json(
			{
				error: 'Could not send your help request. Please try again.',
				detail: emailResult.error,
			},
			{ status: 502 },
		);
	}

	return NextResponse.json({ ok: true });
}
