import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { notifyNewUserSignup } from '@/lib/sendNewUserSignupEmail';
import { notifyUserConfirmed } from '@/lib/email/hooks';
import {
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE_OPTIONS,
	GA_SIGNUP_PENDING_COOKIE,
	GA_SIGNUP_PENDING_COOKIE_OPTIONS,
	X_LEAD_PENDING_COOKIE,
	X_LEAD_PENDING_COOKIE_OPTIONS,
	redirectPathForOnboarding,
} from '@/lib/onboarding';
import { sanitizeAuthReturnPath } from '@/lib/authRedirectMessage';
import { sanitizeRedirectPath } from '@/lib/sanitizeRedirectPath';
import {
	ACQUISITION_COOKIE,
	persistAcquisitionFromCookieStore,
} from '@/lib/persistAcquisition';
import {
	getErrorRedirect,
	getOAuthCookieOrigin,
} from '@/utils/helpers';
import { fetchGooglePeoplePrefill } from '@/lib/googlePeopleProfile';
function buildRedirectUrl(requestUrl: URL, next: string): string {
	const origin = getOAuthCookieOrigin(requestUrl.origin);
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
	const returnPath = sanitizeAuthReturnPath(
		requestUrl.searchParams.get('return'),
	);
	const origin = getOAuthCookieOrigin(requestUrl.origin);
	const errorBase = `${origin}${returnPath}`;

	if (oauthError) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
				oauthError,
				oauthErrorDesc ?? 'Sign-in was cancelled or failed.',
			),
		);
	}

	if (!code) {
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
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
				errorBase,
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
		const raw = authError.message || '';
		const missingVerifier = /code verifier|both auth code/i.test(raw);
		return NextResponse.redirect(
			getErrorRedirect(
				errorBase,
				'oauth_exchange',
				missingVerifier
					? 'Google sign-in expired or cookies were blocked. Allow cookies for this site and try again in the same browser window.'
					: raw,
			),
		);
	}

	try {
		const {
			data: { user: authUser },
		} = await supabase.auth.getUser();
		const {
			data: { session },
		} = await supabase.auth.getSession();
		let user = authUser;

		const googleToken = session?.provider_token;
		const isGoogle =
			user?.app_metadata?.provider === 'google' ||
			user?.identities?.some((identity) => identity.provider === 'google');
		if (user && isGoogle && googleToken) {
			const prefill = await fetchGooglePeoplePrefill(googleToken);
			if (prefill) {
				const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
				const patch: Record<string, string> = {};
				if (prefill.firstName && !String(meta.first_name ?? meta.given_name ?? '').trim()) {
					patch.first_name = prefill.firstName;
				}
				if (prefill.lastName && !String(meta.last_name ?? meta.family_name ?? '').trim()) {
					patch.last_name = prefill.lastName;
				}
				if (prefill.birthDate && !String(meta.birth_date ?? meta.birthday ?? '').trim()) {
					patch.birth_date = prefill.birthDate;
				}
				if (prefill.job && !String(meta.job ?? meta.profession ?? '').trim()) {
					patch.job = prefill.job;
				}
				if (Object.keys(patch).length > 0) {
					const { data: updated } = await supabase.auth.updateUser({ data: patch });
					if (updated.user) user = updated.user;
				}
			}
		}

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
			await persistAcquisitionFromCookieStore(
				user.id,
				request.cookies.get(ACQUISITION_COOKIE)?.value,
			);

			// Match email signup: onboarding + single GA `sign_up` via ?ga_signup=1.
			redirectNext = redirectPathForOnboarding(next, {
				signupConversion: true,
			});
			const withOnboarding = NextResponse.redirect(
				buildRedirectUrl(requestUrl, redirectNext),
			);
			withOnboarding.headers.set('Cache-Control', 'no-store');
			copyResponseCookies(response, withOnboarding);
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
	} catch (err) {
		console.warn('[oauth-callback] signup notify failed:', err);
	}

	return response;
}
