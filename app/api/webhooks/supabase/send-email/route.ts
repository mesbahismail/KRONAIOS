import { NextRequest, NextResponse } from 'next/server';
import {
	handleSupabaseSendEmailHook,
	verifySupabaseSendEmailHook,
} from '@/lib/email/authSendHook';

export const runtime = 'nodejs';

/**
 * Supabase Auth → Send Email Hook.
 * Replaces Supabase default auth templates with Krona React Email + Resend.
 *
 * Configure in Supabase → Authentication → Hooks → Send Email (HTTPS):
 *   URL: https://www.getkrona.app/api/webhooks/supabase/send-email
 *   Secret → SEND_EMAIL_HOOK_SECRET (v1,whsec_…)
 */
export async function POST(request: NextRequest) {
	const payload = await request.text();
	const id = request.headers.get('webhook-id') || '';
	const timestamp = request.headers.get('webhook-timestamp') || '';
	const signature = request.headers.get('webhook-signature') || '';

	if (!id || !timestamp || !signature) {
		return NextResponse.json(
			{
				error: {
					http_code: 400,
					message: 'Missing webhook signature headers',
				},
			},
			{ status: 400 },
		);
	}

	let verified;
	try {
		verified = verifySupabaseSendEmailHook(payload, {
			id,
			timestamp,
			signature,
		});
	} catch (err) {
		console.warn(
			'[supabase send-email hook] verification failed:',
			err instanceof Error ? err.message : 'invalid',
		);
		return NextResponse.json(
			{
				error: {
					http_code: 401,
					message: 'Invalid webhook signature',
				},
			},
			{ status: 401 },
		);
	}

	try {
		const result = await handleSupabaseSendEmailHook(verified);
		if (!result.ok) {
			console.error('[supabase send-email hook] send failed:', result.error);
			return NextResponse.json(
				{
					error: {
						http_code: 500,
						message: result.error,
					},
				},
				{ status: 500 },
			);
		}
		// Empty 200 tells Supabase the hook succeeded (do not fall back to SMTP templates).
		return NextResponse.json({});
	} catch (err) {
		console.error('[supabase send-email hook] handler error:', err);
		return NextResponse.json(
			{
				error: {
					http_code: 500,
					message: err instanceof Error ? err.message : 'Server error',
				},
			},
			{ status: 500 },
		);
	}
}
