import { NextRequest, NextResponse } from 'next/server';
import {
	getEmailPreferences,
	updateEmailPreferences,
} from '@/lib/email/preferences';
import { verifyEmailPreferenceToken } from '@/lib/email/unsubscribe';
import { createClient } from '@/utils/supabase/server';

export const runtime = 'nodejs';

async function resolveUserIdFromRequest(
	request: NextRequest,
	bodyToken?: string,
): Promise<string | null> {
	const queryToken = request.nextUrl.searchParams.get('token');
	const token = bodyToken || queryToken;
	if (token) {
		const verified = verifyEmailPreferenceToken(token);
		if (verified) return verified.userId;
	}

	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	return user?.id ?? null;
}

export async function GET(request: NextRequest) {
	const userId = await resolveUserIdFromRequest(request);
	if (!userId) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}
	const prefs = await getEmailPreferences(userId);
	return NextResponse.json({ preferences: prefs });
}

export async function PATCH(request: NextRequest) {
	const body = (await request.json().catch(() => null)) as Record<
		string,
		unknown
	> | null;
	if (!body) {
		return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
	}

	const userId = await resolveUserIdFromRequest(
		request,
		typeof body.token === 'string' ? body.token : undefined,
	);
	if (!userId) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const prefs = await updateEmailPreferences(userId, {
			marketing_enabled:
				typeof body.marketing_enabled === 'boolean'
					? body.marketing_enabled
					: undefined,
			product_updates_enabled:
				typeof body.product_updates_enabled === 'boolean'
					? body.product_updates_enabled
					: undefined,
			onboarding_enabled:
				typeof body.onboarding_enabled === 'boolean'
					? body.onboarding_enabled
					: undefined,
			pro_offers_enabled:
				typeof body.pro_offers_enabled === 'boolean'
					? body.pro_offers_enabled
					: undefined,
			unsubscribeAll: body.unsubscribe_all === true,
		});
		return NextResponse.json({ preferences: prefs });
	} catch (err) {
		console.error('[email.preferences]', err);
		return NextResponse.json({ error: 'Update failed' }, { status: 500 });
	}
}
