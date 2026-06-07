import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
	getAuthRedirectOrigin,
	getErrorRedirect,
} from '@/utils/helpers';

function sanitizeNext(next: string | null): string {
	if (!next || !next.startsWith('/') || next.startsWith('//')) {
		return '/';
	}
	return next;
}

function buildRedirectUrl(requestUrl: URL, next: string): string {
	const origin = getAuthRedirectOrigin(requestUrl.origin);
	return `${origin}${next.startsWith('/') ? next : `/${next}`}`;
}

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get('code');
	const oauthError = requestUrl.searchParams.get('error');
	const oauthErrorDesc = requestUrl.searchParams.get('error_description');
	const next = sanitizeNext(requestUrl.searchParams.get('next'));
	const origin = getAuthRedirectOrigin(requestUrl.origin);

	if (oauthError) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				oauthError,
				oauthErrorDesc ?? 'Sign-in was cancelled or failed.',
			),
		);
	}

	if (!code) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				'missing_auth',
				'Missing sign-in code. Try Google sign-in again.',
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

	let response = NextResponse.redirect(buildRedirectUrl(requestUrl, next));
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
				response = NextResponse.redirect(buildRedirectUrl(requestUrl, next));
				response.headers.set('Cache-Control', 'no-store');
				cookiesToSet.forEach(({ name, value, options }) => {
					response.cookies.set(name, value, options);
				});
			},
		},
	});

	const { error: authError } = await supabase.auth.exchangeCodeForSession(code);

	if (authError) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				'oauth_exchange',
				authError.message,
			),
		);
	}

	return response;
}
