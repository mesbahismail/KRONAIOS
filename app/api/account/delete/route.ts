import { NextResponse } from 'next/server';

import { deleteUserAccountById } from '@/lib/deleteUserAccount';
import { isKronaOfficeOwner } from '@/lib/kronaOffice';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CONFIRM_WORD = 'delete';

export async function POST(request: Request) {
	const limited = checkRateLimit(
		`account-delete:${clientIpFromRequest(request)}`,
		{ limit: 5, windowMs: 60_000 },
	);
	if (!limited.allowed) {
		return NextResponse.json(
			{ error: 'Too many requests. Try again shortly.' },
			{ status: 429 },
		);
	}

	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	let body: { confirm?: unknown } = {};
	try {
		body = (await request.json()) as { confirm?: unknown };
	} catch {
		return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
	}

	const confirm =
		typeof body.confirm === 'string' ? body.confirm.trim().toLowerCase() : '';
	if (confirm !== CONFIRM_WORD) {
		return NextResponse.json(
			{ error: 'Type delete to confirm account deletion.' },
			{ status: 400 },
		);
	}

	// Keep the Krona Office owner from wiping the control account by accident.
	if (isKronaOfficeOwner(user.email)) {
		return NextResponse.json(
			{
				error:
					'This owner account cannot be deleted from settings. Contact support if you need help.',
			},
			{ status: 403 },
		);
	}

	const result = await deleteUserAccountById(user.id);
	if (!result.ok) {
		return NextResponse.json({ error: result.error }, { status: 500 });
	}

	return NextResponse.json({ ok: true });
}
