import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { notifyNewUserSignup } from '@/lib/sendNewUserSignupEmail';
import { notifyUserConfirmed } from '@/lib/email/hooks';
import {
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_MAX_AGE_SEC,
	ONBOARDING_QUERY_PARAM,
} from '@/lib/onboarding';
import { sanitizeRedirectPath } from '@/lib/sanitizeRedirectPath';
import {
	getAuthRedirectOrigin,
	getErrorRedirect,
} from '@/utils/helpers';

function buildRedirectUrl(requestUrl: URL, next: string): string {
	const origin = getAuthRedirectOrigin(requestUrl.origin);
	return `${origin}${next.startsWith('/') ? next : `/${next}`}`;
}

function isLikelyNewAuthUser(createdAt: string | undefined): boolean {
	if (!createdAt) return false;
	const createdMs = Date.parse(createdAt);
	if (!Number.isFinite(createdMs)) return false;
	// OAuth new accounts usually land here within seconds of creation.
	// Keep a wider window so slow redirects still get the admin alert.
	return Date.now() - createdMs < 60 * 60 * 1000;
}

/** Prefer home with onboarding flag for brand-new OAuth accounts. */
function redirectPathForNewUser(next: string): string {
	const pathOnly = next.split('?')[0] || '/';
	if (pathOnly !== '/') return next;
	const params = new URLSearchParams(
		next.includes('?') ? next.slice(next.indexOf('?') + 1) : '',
	);
	params.set(ONBOARDING_QUERY_PARAM, '1');
	const qs = params.toString();
	return qs ? `/?${qs}` : '/?onboarding=1';
}

function copyResponseCookies(from: NextResponse, to: NextResponse) {
	from.cookies.getAll().forEach((cookie) => {
		to.cookies.set(cookie.name, cookie.value);
	});
}

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get('code');
	const oauthError = requestUrl.searchParams.get('error');
	const oauthErrorDesc = requestUrl.searchParams.get('error_description');
	const next = sanitizeRedirectPath(requestUrl.searchParams.get('next'));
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

	let redirectNext = next;
	let response = NextResponse.redirect(buildRedirectUrl(requestUrl, redirectNext));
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
				response = NextResponse.redirect(buildRedirectUrl(requestUrl, redirectNext));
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

	try {
		const {
			data: { user },
		} = await supabase.auth.getUser();
		if (user && isLikelyNewAuthUser(user.created_at)) {
			const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
			const fullName =
				String(meta.full_name ?? meta.name ?? '').trim() ||
				[meta.first_name, meta.last_name]
					.map((part) => String(part ?? '').trim())
					.filter(Boolean)
					.join(' ') ||
				user.email ||
				'New user';
			await notifyNewUserSignup({
				userId: user.id,
				email: user.email,
				name: fullName,
				method: 'oauth',
			});
			await notifyUserConfirmed(user.id);

			// Match email signup: queue the in-app get-started tour for new Google users.
			redirectNext = redirectPathForNewUser(next);
			const withOnboarding = NextResponse.redirect(
				buildRedirectUrl(requestUrl, redirectNext),
			);
			withOnboarding.headers.set('Cache-Control', 'no-store');
			copyResponseCookies(response, withOnboarding);
			withOnboarding.cookies.set(ONBOARDING_PENDING_COOKIE, '1', {
				path: '/',
				maxAge: ONBOARDING_PENDING_MAX_AGE_SEC,
				sameSite: 'lax',
			});
			return withOnboarding;
		}
	} catch (err) {
		console.warn('[oauth-callback] signup notify failed:', err);
	}

	return response;
}
