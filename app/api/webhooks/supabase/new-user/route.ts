import { NextRequest, NextResponse } from 'next/server';
import { deliverSignupAdminNotification } from '@/lib/signupAdminNotify';

export const runtime = 'nodejs';

type DbWebhookPayload = {
	type?: string;
	table?: string;
	schema?: string;
	record?: {
		id?: string;
		email?: string | null;
		full_name?: string | null;
		first_name?: string | null;
		last_name?: string | null;
	} | null;
};

function getWebhookSecret(): string | null {
	return (
		process.env.SUPABASE_NEW_USER_WEBHOOK_SECRET?.trim() ||
		process.env.CRON_SECRET?.trim() ||
		null
	);
}

function authorize(request: NextRequest): boolean {
	const secret = getWebhookSecret();
	if (!secret) return false;

	const auth = request.headers.get('authorization');
	const bearer = auth?.startsWith('Bearer ') ? auth.slice(7).trim() : null;
	if (bearer && bearer === secret) return true;

	const headerSecret =
		request.headers.get('x-krona-webhook-secret')?.trim() ||
		request.headers.get('x-supabase-webhook-secret')?.trim();
	return Boolean(headerSecret && headerSecret === secret);
}

/**
 * Supabase Database Webhook target for public.profiles INSERT.
 * Configure in Supabase → Database → Webhooks:
 *   URL: https://www.getkrona.app/api/webhooks/supabase/new-user
 *   Header: Authorization: Bearer <SUPABASE_NEW_USER_WEBHOOK_SECRET or CRON_SECRET>
 *   Events: INSERT on public.profiles
 */
export async function POST(request: NextRequest) {
	if (!authorize(request)) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	let payload: DbWebhookPayload;
	try {
		payload = (await request.json()) as DbWebhookPayload;
	} catch {
		return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
	}

	if (payload.type && payload.type !== 'INSERT') {
		return NextResponse.json({ ok: true, skipped: true, reason: 'not_insert' });
	}
	if (payload.table && payload.table !== 'profiles') {
		return NextResponse.json({ ok: true, skipped: true, reason: 'wrong_table' });
	}

	const record = payload.record;
	const userId = record?.id?.trim();
	if (!userId) {
		return NextResponse.json({ error: 'Missing record.id' }, { status: 400 });
	}

	const name =
		String(record?.full_name ?? '').trim() ||
		[record?.first_name, record?.last_name]
			.map((part) => String(part ?? '').trim())
			.filter(Boolean)
			.join(' ') ||
		record?.email ||
		'New user';

	const result = await deliverSignupAdminNotification({
		userId,
		email: record?.email,
		name,
		method: 'email',
	});

	if (!result.ok) {
		console.warn('[webhooks/supabase/new-user] send failed:', result.error);
		return NextResponse.json(
			{ ok: false, error: result.error },
			{ status: 502 },
		);
	}

	return NextResponse.json({ ok: true, userId });
}
