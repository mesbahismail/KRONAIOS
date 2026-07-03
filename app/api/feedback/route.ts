import { NextResponse } from 'next/server';
import { fetchFeedbackUserContext } from '@/lib/feedbackUserContext';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { sendFeedbackEmail } from '@/lib/sendFeedbackEmail';
import { isResendConfigured } from '@/lib/resendConfig';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

type FeedbackBody = {
	message?: unknown;
};

export async function POST(request: Request) {
	if (!isResendConfigured()) {
		return NextResponse.json(
			{
				error:
					'Feedback email is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.',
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

	const rate = checkRateLimit(`feedback:${user.id}:${clientIpFromRequest(request)}`, {
		limit: 10,
		windowMs: 60 * 60 * 1000,
	});
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many feedback submissions. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
		);
	}

	let body: FeedbackBody;
	try {
		body = (await request.json()) as FeedbackBody;
	} catch {
		return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
	}

	const message = typeof body.message === 'string' ? body.message.trim() : '';
	if (!message) {
		return NextResponse.json({ error: 'Message is required' }, { status: 400 });
	}
	if (message.length > 5000) {
		return NextResponse.json({ error: 'Message is too long' }, { status: 400 });
	}

	const { data, error } = await supabase
		.from('feedback')
		.insert({
			user_id: user.id,
			message,
		})
		.select('id')
		.single();

	if (error || !data) {
		if (error) {
			console.error('[feedback] insert failed:', error.code, error.message);
		}
		const hint =
			error?.code === '42P01'
				? 'Feedback storage is not set up yet. Run the latest Supabase migrations.'
				: 'Could not save feedback.';
		return NextResponse.json(
			{ error: hint, code: error?.code },
			{ status: 500 },
		);
	}

	const feedbackUser = await fetchFeedbackUserContext(supabase, user);

	const emailResult = await sendFeedbackEmail({
		message,
		userId: user.id,
		userEmail: user.email,
		userName: feedbackUser.userName,
		payingStatus: feedbackUser.payingStatus,
		subscriptionStatus: feedbackUser.subscriptionStatus,
		feedbackId: data.id,
	});

	if (!emailResult.ok) {
		return NextResponse.json(
			{
				error: 'Feedback was saved but the email could not be sent. Please try again.',
				detail: emailResult.error,
			},
			{ status: 502 },
		);
	}

	return NextResponse.json({ ok: true, id: data.id });
}
