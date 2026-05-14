import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getErrorRedirect } from '@/utils/helpers';

function sanitizeNext(next: string | null): string {
	if (!next || !next.startsWith('/') || next.startsWith('//')) {
		return '/timer';
	}
	return next;
}

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get('code');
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

	if (!code) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				'missing_code',
				'Missing authorization code. Please try signing in again.',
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

	const forwardedHost = request.headers.get('x-forwarded-host');
	const isLocalEnv = process.env.NODE_ENV === 'development';

	const destination = isLocalEnv
		? `${origin}${next}`
		: forwardedHost
			? `https://${forwardedHost}${next}`
			: `${origin}${next}`;

	// Session cookies must be set on this same Response (Route Handler + redirect).
	const response = NextResponse.redirect(destination);
	response.headers.set('Cache-Control', 'no-store');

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

	const { error } = await supabase.auth.exchangeCodeForSession(code);

	if (error) {
		return NextResponse.redirect(
			getErrorRedirect(
				`${origin}/signin`,
				error.name,
				"Sorry, we weren't able to log you in. Please try again.",
			),
		);
	}

	return response;
}
