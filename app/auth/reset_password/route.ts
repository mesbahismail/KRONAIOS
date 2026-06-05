import { createServerClient } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import {
	getAuthRedirectOrigin,
	getErrorRedirect,
	getStatusRedirect,
} from '@/utils/helpers';

function buildUpdatePasswordRedirect(origin: string) {
	return getStatusRedirect(
		`${origin}/signin/update_password`,
		'You are now signed in.',
		'Please enter a new password for your account.',
	);
}

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get('code');
	const token_hash = requestUrl.searchParams.get('token_hash');
	const typeParam = requestUrl.searchParams.get('type');
	const origin = getAuthRedirectOrigin(requestUrl.origin);

	if (!code && !(token_hash && typeParam === 'recovery')) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin/forgot_password`,
				'missing_auth',
				'Missing password reset token. Please request a new reset link.',
			),
		);
	}

	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const supabaseKey = (
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
	)?.trim();

	if (!supabaseUrl || !supabaseKey) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin/forgot_password`,
				'configuration',
				'Authentication is not configured on the server.',
			),
		);
	}

	let response = NextResponse.redirect(buildUpdatePasswordRedirect(origin));
	response.headers.set('Cache-Control', 'no-store');

	const supabase = createServerClient(supabaseUrl, supabaseKey, {
		cookies: {
			getAll() {
				return request.cookies.getAll();
			},
			setAll(cookiesToSet) {
				cookiesToSet.forEach(({ name, value }) => {
					request.cookies.set(name, value);
				});
				response = NextResponse.redirect(buildUpdatePasswordRedirect(origin));
				response.headers.set('Cache-Control', 'no-store');
				cookiesToSet.forEach(({ name, value, options }) => {
					response.cookies.set(name, value, options);
				});
			},
		},
	});

	let authError: Error | null = null;

	if (token_hash && typeParam === 'recovery') {
		const { error } = await supabase.auth.verifyOtp({
			token_hash,
			type: 'recovery' as EmailOtpType,
		});
		authError = error;
	} else if (code) {
		const { error } = await supabase.auth.exchangeCodeForSession(code);
		authError = error;
	}

	if (authError) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin/forgot_password`,
				authError.name,
				"Sorry, we weren't able to log you in. Please try again.",
			),
		);
	}

	return response;
}
