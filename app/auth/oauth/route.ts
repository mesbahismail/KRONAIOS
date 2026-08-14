import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { Provider } from '@supabase/supabase-js';
import { sanitizeAuthReturnPath } from '@/lib/authRedirectMessage';
import { sanitizeRedirectPath } from '@/lib/sanitizeRedirectPath';
import {
	getErrorRedirect,
	getOAuthCallbackURL,
	getOAuthCookieOrigin,
} from '@/utils/helpers';
import { GOOGLE_PEOPLE_SCOPES } from '@/lib/googlePeopleProfile';

const ALLOWED_PROVIDERS = new Set<string>(['google', 'x']);

/**
 * Starts OAuth on the server so the PKCE code verifier is written via Set-Cookie
 * on the redirect response. Browser-only document.cookie often fails in Incognito
 * (or when apex/www hosts differ), which surfaces as:
 * "both auth code and code verifier should be non-empty".
 */
export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const providerParam = (requestUrl.searchParams.get('provider') ?? 'google')
		.trim()
		.toLowerCase();
	const next = sanitizeRedirectPath(requestUrl.searchParams.get('next'));
	const returnPath = sanitizeAuthReturnPath(
		requestUrl.searchParams.get('return'),
	);
	const cookieOrigin = getOAuthCookieOrigin(requestUrl.origin);
	const errorBase = `${cookieOrigin}${returnPath}`;

	if (!ALLOWED_PROVIDERS.has(providerParam)) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
				'invalid_provider',
				'Unsupported sign-in provider.',
			),
		);
	}

	// Bounce apex → www (or whatever SITE_URL is) before setting the verifier cookie.
	if (requestUrl.origin.replace(/\/+$/, '') !== cookieOrigin) {
		const dest = new URL('/auth/oauth', cookieOrigin);
		dest.searchParams.set('provider', providerParam);
		dest.searchParams.set('next', next);
		dest.searchParams.set('return', returnPath);
		return NextResponse.redirect(dest);
	}

	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const supabaseKey = (
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
	)?.trim();

	if (!supabaseUrl || !supabaseKey) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
				'configuration',
				'Authentication is not configured on the server.',
			),
		);
	}

	const redirectTo = `${getOAuthCallbackURL(cookieOrigin)}?next=${encodeURIComponent(next)}&return=${encodeURIComponent(returnPath)}`;

	type CookieToSet = {
		name: string;
		value: string;
		options?: Parameters<NextResponse['cookies']['set']>[2];
	};
	const pendingCookies: CookieToSet[] = [];

	const supabase = createServerClient(supabaseUrl, supabaseKey, {
		cookies: {
			getAll() {
				return request.cookies.getAll();
			},
			setAll(cookiesToSet) {
				pendingCookies.splice(0, pendingCookies.length, ...cookiesToSet);
			},
		},
	});

	const { data, error } = await supabase.auth.signInWithOAuth({
		// Supabase OAuth 2.0 X provider id is `x` (legacy OAuth 1.0a was `twitter`).
		// SDK types may lag behind Auth; cast until Provider includes `x`.
		provider: providerParam as Provider,
		options: {
			redirectTo,
			skipBrowserRedirect: true,
			...(providerParam === 'google'
				? {
						scopes: GOOGLE_PEOPLE_SCOPES,
						queryParams: { access_type: 'offline' },
					}
				: {}),
		},
	});

	if (error || !data.url) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
				'oauth_start',
				error?.message ??
					'Could not start sign-in. Enable the provider in Supabase and allow this callback URL.',
			),
		);
	}

	const response = NextResponse.redirect(data.url);
	response.headers.set('Cache-Control', 'no-store');
	pendingCookies.forEach(({ name, value, options }) => {
		response.cookies.set(name, value, options);
	});
	return response;
}
