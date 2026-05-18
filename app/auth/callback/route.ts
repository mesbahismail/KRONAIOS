import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { getErrorRedirect } from '@/utils/helpers';

function sanitizeNext(next: string | null): string {
	if (!next || !next.startsWith('/') || next.startsWith('//')) {
		return '/';
	}
	return next;
}

function isEmailOtpType(value: string): value is EmailOtpType {
	return ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'].includes(
		value,
	);
}

function buildRedirectResponse(
	request: NextRequest,
	requestUrl: URL,
	next: string,
): NextResponse {
	const forwardedHost = request.headers.get('x-forwarded-host');
	const isLocalEnv = process.env.NODE_ENV === 'development';
	const origin = requestUrl.origin;

	const destination = isLocalEnv
		? `${origin}${next}`
		: forwardedHost
			? `https://${forwardedHost}${next}`
			: `${origin}${next}`;

	const response = NextResponse.redirect(destination);
	response.headers.set('Cache-Control', 'no-store');
	return response;
}

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get('code');
	const token_hash = requestUrl.searchParams.get('token_hash');
	const typeParam = requestUrl.searchParams.get('type');
	const oauthError = requestUrl.searchParams.get('error');
	const oauthErrorDesc = requestUrl.searchParams.get('error_description');
	const next = sanitizeNext(requestUrl.searchParams.get('next'));
	const origin = requestUrl.origin;

	if (oauthError) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				oauthError,
				oauthErrorDesc ?? 'Sign-in was cancelled or failed.',
			),
		);
	}

	if (!code && !(token_hash && typeParam)) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				'missing_auth',
				'Missing sign-in token. Open the latest link from your email or request a new magic link.',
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
				`${origin}/signin`,
				'configuration',
				'Authentication is not configured on the server.',
			),
		);
	}

	const response = buildRedirectResponse(request, requestUrl, next);

	const supabase = createServerClient(supabaseUrl, supabaseKey, {
		cookies: {
			getAll() {
				return request.cookies.getAll();
			},
			setAll(cookiesToSet) {
				for (const { name, value, options } of cookiesToSet) {
					response.cookies.set(name, value, options);
				}
			},
		},
	});

	let authError: Error | null = null;

	if (token_hash) {
		if (!typeParam || !isEmailOtpType(typeParam)) {
			return NextResponse.redirect(
				getErrorRedirect(
					`${origin}/signin`,
					'invalid_type',
					'Invalid sign-in link. Please request a new magic link.',
				),
			);
		}

		const otpType: EmailOtpType = typeParam;
		const { error } = await supabase.auth.verifyOtp({
			token_hash,
			type: otpType,
		});
		authError = error;
	} else if (code) {
		const { error } = await supabase.auth.exchangeCodeForSession(code);
		authError = error;
	}

	if (authError) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				authError.name,
				"Sorry, we weren't able to log you in. The link may have expired — request a new magic link.",
			),
		);
	}

	return response;
}
