import { NextRequest, NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import { fetchUserAccessContextForUser } from '@/lib/access';
import { EMAIL_TEMPLATE_KEYS, EMAIL_SEQUENCE_KEYS } from '@/lib/email/types';
import {
	enrollInFreeToProSequence,
	enrollInNewUserOnboarding,
	enrollInProOnboarding,
	processDueSequenceSteps,
	resetSequenceEnrollment,
} from '@/lib/email/sequences';
import { isEmailTestMode, isTestRecipientAllowed } from '@/lib/email/config';
import { sendTransactionalEmail } from '@/lib/email/send';
import { renderEmailTemplate } from '@/lib/email/templates';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import type { EmailSequenceKey } from '@/lib/email/types';

export const runtime = 'nodejs';

async function requireAdmin() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
	const access = await fetchUserAccessContextForUser(supabase, user);
	if (!userIsAdmin({ email: access.email, role: access.role })) {
		return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
	}
	return { user, access };
}

export async function GET() {
	const auth = await requireAdmin();
	if ('error' in auth && auth.error) return auth.error;

	const admin = createAdminClient();
	const { data: events } = await admin
		.from('email_events')
		.select('id, user_id, email_key, sequence_key, event_type, occurred_at, provider_message_id')
		.order('occurred_at', { ascending: false })
		.limit(40);

	return NextResponse.json({
		testMode: isEmailTestMode(),
		templates: EMAIL_TEMPLATE_KEYS,
		sequences: EMAIL_SEQUENCE_KEYS,
		events: events ?? [],
	});
}

export async function POST(request: NextRequest) {
	const auth = await requireAdmin();
	if ('error' in auth && auth.error) return auth.error;

	const rate = checkRateLimit(
		`email-lab:${auth.user!.id}:${clientIpFromRequest(request)}`,
		{ limit: 20, windowMs: 60_000 },
	);
	if (!rate.allowed) {
		return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
	}

	const body = (await request.json().catch(() => null)) as Record<
		string,
		unknown
	> | null;
	if (!body || typeof body.action !== 'string') {
		return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
	}

	const action = body.action;

	if (action === 'send_test') {
		const to = typeof body.to === 'string' ? body.to.trim() : '';
		const emailKey = typeof body.emailKey === 'string' ? body.emailKey : '';
		if (!to || !emailKey) {
			return NextResponse.json({ error: 'to and emailKey required' }, { status: 400 });
		}
		if (!isTestRecipientAllowed(to)) {
			return NextResponse.json(
				{ error: 'Recipient not on EMAIL_TEST_RECIPIENT_ALLOWLIST' },
				{ status: 400 },
			);
		}
		const rendered = renderEmailTemplate(emailKey, {
			firstName: typeof body.firstName === 'string' ? body.firstName : 'Amine',
			userId: auth.user!.id,
			actionUrl:
				typeof body.actionUrl === 'string'
					? body.actionUrl
					: 'https://www.getkrona.app/auth/callback?token=preview',
		});
		const result = await sendTransactionalEmail({
			to,
			subject: `[TEST] ${rendered.subject}`,
			react: rendered.react,
			userId: auth.user!.id,
			emailKey,
			tags: [{ name: 'campaign', value: 'email_lab' }],
		});
		return NextResponse.json(result);
	}

	if (action === 'enroll') {
		const sequenceKey = body.sequenceKey as EmailSequenceKey;
		const userId =
			typeof body.userId === 'string' && body.userId
				? body.userId
				: auth.user!.id;
		if (!EMAIL_SEQUENCE_KEYS.includes(sequenceKey)) {
			return NextResponse.json({ error: 'Invalid sequence' }, { status: 400 });
		}
		if (sequenceKey === 'new_user_onboarding') {
			return NextResponse.json(await enrollInNewUserOnboarding(userId));
		}
		if (sequenceKey === 'free_to_pro') {
			return NextResponse.json(await enrollInFreeToProSequence(userId));
		}
		return NextResponse.json(await enrollInProOnboarding(userId));
	}

	if (action === 'reset') {
		if (!isEmailTestMode()) {
			return NextResponse.json(
				{ error: 'Reset requires EMAIL_TEST_MODE (non-production)' },
				{ status: 400 },
			);
		}
		const sequenceKey = body.sequenceKey as EmailSequenceKey;
		const userId =
			typeof body.userId === 'string' && body.userId
				? body.userId
				: auth.user!.id;
		return NextResponse.json(await resetSequenceEnrollment(userId, sequenceKey));
	}

	if (action === 'process_due') {
		const result = await processDueSequenceSteps({
			userId: typeof body.userId === 'string' ? body.userId : undefined,
			sequenceKey: body.sequenceKey as EmailSequenceKey | undefined,
		});
		return NextResponse.json(result);
	}

	return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
