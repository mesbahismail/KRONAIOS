import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

type FeedbackBody = {
	message?: unknown;
};

export async function POST(request: Request) {
	const supabase = await createClient();
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();

	if (authError || !user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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

	return NextResponse.json({ ok: true, id: data.id });
}
