import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { sanitizeRedirectPath } from '@/lib/sanitizeRedirectPath';
import {
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE_OPTIONS,
	redirectPathForOnboarding,
} from '@/lib/onboarding';
import {
	getAuthRedirectOrigin,
	getErrorRedirect,
} from '@/utils/helpers';
import { notifyUserConfirmed } from '@/lib/email/hooks';
import {
	GA_SIGNUP_PENDING_COOKIE,
	GA_SIGNUP_PENDING_COOKIE_OPTIONS,
	X_LEAD_PENDING_COOKIE,
	X_LEAD_PENDING_COOKIE_OPTIONS,
} from '@/lib/onboarding';
import {
	ACQUISITION_COOKIE,
	persistAcquisitionFromCookieStore,
} from '@/lib/persistAcquisition';

function isEmailOtpType(value: string): value is EmailOtpType {
	return ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'].includes(
		value,
	);
}

function buildRedirectUrl(requestUrl: URL, next: string): string {
	const origin = getAuthRedirectOrigin(requestUrl.origin);
	return `${origin}${next.startsWith('/') ? next : `/${next}`}`;
}

function isLikelyNewAuthUser(createdAt: string | undefined): boolean {
	if (!createdAt) return false;
	const createdMs = Date.parse(createdAt);
	if (!Number.isFinite(createdMs)) return false;
	return Date.now() - createdMs < 60 * 60 * 1000;
}

function copyResponseCookies(from: NextResponse, to: NextResponse) {
	from.cookies.getAll().forEach((cookie) => {
		to.cookies.set(cookie.name, cookie.value);
	});
}

function withOnboardingRedirect(
	requestUrl: URL,
	baseResponse: NextResponse,
	next: string,
): NextResponse {
	const redirectNext = redirectPathForOnboarding(next, {
		signupConversion: true,
	});
	const withOnboarding = NextResponse.redirect(
		buildRedirectUrl(requestUrl, redirectNext),
	);
	withOnboarding.headers.set('Cache-Control', 'no-store');
	copyResponseCookies(baseResponse, withOnboarding);
	withOnboarding.cookies.set(
		ONBOARDING_PENDING_COOKIE,
		'1',
		ONBOARDING_PENDING_COOKIE_OPTIONS,
	);
	withOnboarding.cookies.set(
		GA_SIGNUP_PENDING_COOKIE,
		'1',
		GA_SIGNUP_PENDING_COOKIE_OPTIONS,
	);
	withOnboarding.cookies.set(
		X_LEAD_PENDING_COOKIE,
		'1',
		X_LEAD_PENDING_COOKIE_OPTIONS,
	);
	return withOnboarding;
}

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const code = requestUrl.searchParams.get('code');
	const token_hash = requestUrl.searchParams.get('token_hash');
	const typeParam = requestUrl.searchParams.get('type');
	const oauthError = requestUrl.searchParams.get('error');
	const oauthErrorDesc = requestUrl.searchParams.get('error_description');
	const next = sanitizeRedirectPath(requestUrl.searchParams.get('next'));
	const origin = getAuthRedirectOrigin(requestUrl.origin);
	const errorBase = `${origin}/signin/password_signin`;

	if (oauthError) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
				oauthError,
				oauthErrorDesc ?? 'Sign-in was cancelled or failed.',
			),
		);
	}

	if (!code && !(token_hash && typeParam)) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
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
				errorBase,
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

	let authError: Error | null = null;

	if (token_hash) {
		if (!typeParam || !isEmailOtpType(typeParam)) {
			return NextResponse.redirect(
				getErrorRedirect(
					errorBase,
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
				errorBase,
				authError.name,
				"Sorry, we weren't able to log you in. The link may have expired — request a new magic link.",
			),
		);
	}

	const isSignupConfirm =
		typeParam === 'signup' ||
		typeParam === 'email' ||
		typeParam === 'invite';

	// Enrollment + onboarding for newly confirmed accounts (signup / email OTP).
	if (isSignupConfirm) {
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (user?.id) {
				await notifyUserConfirmed(user.id);
				await persistAcquisitionFromCookieStore(
					user.id,
					request.cookies.get(ACQUISITION_COOKIE)?.value,
				);
			}
			return withOnboardingRedirect(requestUrl, response, next);
		} catch (err) {
			console.warn('[auth/callback] lifecycle enroll skipped:', err);
			return withOnboardingRedirect(requestUrl, response, next);
		}
	}

	if (code && !typeParam) {
		// PKCE confirm flows may omit type; treat fresh accounts like signup.
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (user?.id && isLikelyNewAuthUser(user.created_at)) {
				await notifyUserConfirmed(user.id);
				await persistAcquisitionFromCookieStore(
					user.id,
					request.cookies.get(ACQUISITION_COOKIE)?.value,
				);
				return withOnboardingRedirect(requestUrl, response, next);
			}
		} catch (err) {
			console.warn('[auth/callback] lifecycle enroll skipped:', err);
		}
	}

	return response;
}
