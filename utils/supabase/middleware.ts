import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import {
	applyAccessCacheCookie,
	encodeProfileCompleteCookie,
	PROFILE_COMPLETE_COOKIE,
	readProfileCompleteCookie,
	ACCESS_CACHE_COOKIE,
	decodeAccessCache,
} from '@/lib/middlewareAccessCache';
import { hasBirthday } from '@/lib/profileBirthday';
import {
	DASHBOARD_UPGRADE_SUCCESS_URL,
	getAccessBlockReason,
	isBillingSuccessPath,
	isPostCheckoutReturn,
} from '@/lib/subscription';
import {
	isPremiumAppPath,
	premiumFeatureKeyFromPath,
} from '@/lib/premiumFeatures';
import { isKronaOfficeOwner } from '@/lib/kronaOffice';

function setAccessHeaders(
	requestHeaders: Headers,
	flags: { hasAccess: boolean; isAdmin: boolean; profileComplete: boolean },
) {
	requestHeaders.set(
		'x-krona-access',
		JSON.stringify({
			hasAccess: flags.hasAccess,
			isAdmin: flags.isAdmin,
			profileComplete: flags.profileComplete,
			fromCache: true,
		}),
	);
}

function attachAccessCacheCookies(
	response: NextResponse,
	userId: string,
	flags: { hasAccess: boolean; isAdmin: boolean; profileComplete: boolean },
) {
	applyAccessCacheCookie(response.cookies, userId, flags);
	if (flags.profileComplete) {
		response.cookies.set(PROFILE_COMPLETE_COOKIE, encodeProfileCompleteCookie(userId), {
			httpOnly: true,
			sameSite: 'lax',
			path: '/',
			maxAge: 60 * 60 * 24 * 365,
		});
	}
}

function copyCookies(from: NextResponse, to: NextResponse) {
	for (const cookie of from.cookies.getAll()) {
		const { name, value, ...opts } = cookie;
		to.cookies.set(name, value, opts);
	}
}

const PUBLIC_PATH_PREFIXES = [
	'/landing',
	'/signin',
	'/auth',
	'/login',
	'/about',
	'/terms',
	'/privacy',
	'/refund',
	'/contact',
] as const;

function isGoogleSiteVerificationPath(pathname: string): boolean {
	return /^\/google[0-9a-f]+\.html$/i.test(pathname);
}

const SUBSCRIPTION_EXEMPT_PREFIXES = [
	'/subscribe',
	'/billing',
	'/complete-profile',
	'/signin',
	'/auth',
] as const;

function pathStartsWith(pathname: string, prefixes: readonly string[]) {
	return prefixes.some((prefix) => pathname.startsWith(prefix));
}

/** Ads + pixels must stay on www so twclid / _fbc / gclid cookies survive Google sign-in. */
function redirectApexToWww(request: NextRequest): NextResponse | null {
	const host = (
		request.headers.get('x-forwarded-host') ||
		request.headers.get('host') ||
		''
	)
		.split(',')[0]
		.trim()
		.toLowerCase()
		.replace(/:\d+$/, '');
	if (host !== 'getkrona.app') return null;
	const dest = new URL(
		`${request.nextUrl.pathname}${request.nextUrl.search}`,
		'https://www.getkrona.app',
	);
	return NextResponse.redirect(dest, 308);
}

export async function updateSession(request: NextRequest) {
	const apexRedirect = redirectApexToWww(request);
	if (apexRedirect) return apexRedirect;

	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const supabaseKey = (
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
	)?.trim();

	if (!supabaseUrl || !supabaseKey) {
		console.error(
			'[middleware] Missing NEXT_PUBLIC_SUPABASE_URL or publishable/anon key — set them in Vercel env.',
		);
		return NextResponse.next({
			request: { headers: request.headers },
		});
	}

	const forwardRequestHeaders = () => {
		const requestHeaders = new Headers(request.headers);
		if (!requestHeaders.has('x-krona-pathname')) {
			requestHeaders.set('x-krona-pathname', request.nextUrl.pathname);
		}
		return requestHeaders;
	};

	let supabaseResponse = NextResponse.next({
		request: { headers: forwardRequestHeaders() },
	});

	try {
		const supabase = createServerClient(supabaseUrl, supabaseKey, {
			cookies: {
				getAll() {
					return request.cookies.getAll();
				},
				setAll(cookiesToSet) {
					cookiesToSet.forEach(({ name, value }) => {
						request.cookies.set(name, value);
					});
					supabaseResponse = NextResponse.next({
						request: { headers: forwardRequestHeaders() },
					});
					cookiesToSet.forEach(({ name, value, options }) => {
						supabaseResponse.cookies.set(name, value, options);
					});
				},
			},
		});

		const {
			data: { user },
		} = await supabase.auth.getUser();

		const pathname = request.nextUrl.pathname;
		const postCheckoutReturn = isPostCheckoutReturn(
			pathname,
			request.nextUrl.search,
		);

		// Supabase may redirect to Site URL (/) with ?code= when callback path is misconfigured.
		if (
			(pathname === '/' || pathname === '/landing') &&
			request.nextUrl.searchParams.has('code')
		) {
			const dest = new URL('/auth/oauth-callback', request.nextUrl.origin);
			request.nextUrl.searchParams.forEach((value, key) => {
				dest.searchParams.set(key, value);
			});
			if (!dest.searchParams.has('next')) {
				dest.searchParams.set('next', '/');
			}
			const redirect = NextResponse.redirect(dest);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		const isPublicPath =
			pathname === '/' ||
			pathStartsWith(pathname, PUBLIC_PATH_PREFIXES) ||
			isGoogleSiteVerificationPath(pathname);

		if (
			!user &&
			!isPublicPath &&
			!pathname.startsWith('/api/webhooks')
		) {
			const redirect = NextResponse.redirect(
				new URL('/signin', request.nextUrl.origin),
			);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		let hasAccess = false;
		let isAdmin = false;
		let profileComplete = false;
		let accessBlockReason = 'no_subscription' as ReturnType<
			typeof getAccessBlockReason
		>;

		if (user) {
			const cachedAccess = decodeAccessCache(request.cookies.get(ACCESS_CACHE_COOKIE)?.value);
			const cachedProfileComplete = readProfileCompleteCookie(
				request.cookies.get(PROFILE_COMPLETE_COOKIE)?.value,
				user.id,
			);
			const skipAccessCache =
				pathname.startsWith('/subscribe') ||
				isBillingSuccessPath(pathname) ||
				postCheckoutReturn;

			if (!skipAccessCache && cachedAccess && cachedAccess.uid === user.id) {
				hasAccess = cachedAccess.hasAccess;
				isAdmin = cachedAccess.isAdmin;
				profileComplete = cachedAccess.profileComplete || cachedProfileComplete;
			} else {
				try {
					const accessContext = await fetchUserAccessContextForUser(
						supabase,
						user,
					);
					isAdmin = userIsAdmin({
						email: accessContext.email,
						role: accessContext.role,
					});
					accessBlockReason = getAccessBlockReason(accessContext.subscription);
					hasAccess = userHasAppAccess(accessContext);
					profileComplete = cachedProfileComplete;
				} catch (err) {
					console.warn('[middleware] access lookup failed:', err);
					isAdmin = userIsAdmin({ email: user.email });
					hasAccess = isAdmin;
				}
			}

			const requestHeaders = forwardRequestHeaders();
			setAccessHeaders(requestHeaders, { hasAccess, isAdmin, profileComplete });
			requestHeaders.set('x-krona-authed', '1');
			const nextWithHeaders = NextResponse.next({
				request: { headers: requestHeaders },
			});
			copyCookies(supabaseResponse, nextWithHeaders);
			attachAccessCacheCookies(nextWithHeaders, user.id, {
				hasAccess,
				isAdmin,
				profileComplete,
			});
			supabaseResponse = nextWithHeaders;
		}

		const settingsSubscriptionTab =
			pathname.startsWith('/settings') &&
			(request.nextUrl.searchParams.get('tab') === 'subscription' ||
				request.nextUrl.searchParams.get('tab') === 'plans');

		// Krona Office is owner-only — block page + API before any other access rules.
		const isOfficePath =
			pathname === '/office' ||
			pathname.startsWith('/office/') ||
			pathname.startsWith('/api/office');
		if (isOfficePath) {
			if (!user || !isKronaOfficeOwner(user.email)) {
				if (pathname.startsWith('/api/office')) {
					const notFound = NextResponse.json(
						{ error: 'Not found' },
						{ status: 404 },
					);
					copyCookies(supabaseResponse, notFound);
					return notFound;
				}
				const redirect = NextResponse.redirect(
					new URL(user ? '/' : '/signin', request.nextUrl.origin),
				);
				copyCookies(supabaseResponse, redirect);
				return redirect;
			}
		}

		// Admins skip subscribe, profile, and post-checkout flows entirely.
		if (user && isAdmin) {
			const adminBlockedPaths = [
				'/subscribe',
				'/complete-profile',
				'/landing',
				'/login',
				'/signin',
			];
			const shouldSendAdminHome =
				postCheckoutReturn ||
				adminBlockedPaths.some((prefix) => pathname.startsWith(prefix));

			if (shouldSendAdminHome) {
				const redirect = NextResponse.redirect(
					new URL('/', request.nextUrl.origin),
				);
				copyCookies(supabaseResponse, redirect);
				return redirect;
			}

			return supabaseResponse;
		}

		// Subscribed users should not sit on the post-checkout URL.
		if (user && postCheckoutReturn && hasAccess) {
			const redirect = NextResponse.redirect(
				new URL(DASHBOARD_UPGRADE_SUCCESS_URL, request.nextUrl.origin),
			);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		if (user && !pathname.startsWith('/complete-profile') && !profileComplete) {
			const { data: personal, error } = await supabase
				.from('personal')
				.select('birthday')
				.eq('user_id', user.id)
				.maybeSingle();

			if (error) {
				console.warn('[middleware] personal row lookup failed:', error.message);
			} else {
				const birthdayMissing = !hasBirthday(
					personal?.birthday,
					user.user_metadata as Record<string, unknown>,
				);
				const profileExempt = pathStartsWith(pathname, [
					'/signin',
					'/auth',
					'/subscribe',
					'/billing',
				]);

				if (!birthdayMissing) {
					profileComplete = true;
					attachAccessCacheCookies(supabaseResponse, user.id, {
						hasAccess,
						isAdmin,
						profileComplete: true,
					});
				} else if (!profileExempt) {
					const redirectUrl = new URL(
						'/complete-profile',
						request.nextUrl.origin,
					);
					// Keep signup conversion + onboarding flags across the profile gate.
					for (const key of ['ga_signup', 'onboarding']) {
						const value = request.nextUrl.searchParams.get(key);
						if (value) redirectUrl.searchParams.set(key, value);
					}
					if (
						!redirectUrl.searchParams.has('ga_signup') &&
						(request.cookies.get('krona_pending_ga_signup')?.value === '1' ||
							request.cookies.get('krona_pending_x_lead')?.value === '1')
					) {
						redirectUrl.searchParams.set('ga_signup', '1');
					}
					const redirect = NextResponse.redirect(redirectUrl);
					copyCookies(supabaseResponse, redirect);
					return redirect;
				}
			}
		}

		if (
			user &&
			!hasAccess &&
			isPremiumAppPath(pathname) &&
			!pathStartsWith(pathname, SUBSCRIPTION_EXEMPT_PREFIXES) &&
			!settingsSubscriptionTab &&
			!postCheckoutReturn
		) {
			const subscribeUrl = new URL('/subscribe', request.nextUrl.origin);
			if (accessBlockReason !== 'none') {
				subscribeUrl.searchParams.set('reason', accessBlockReason);
			}
			const feature = premiumFeatureKeyFromPath(pathname);
			if (feature) {
				subscribeUrl.searchParams.set('feature', feature);
			}
			const redirect = NextResponse.redirect(subscribeUrl);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		if (user && pathname === '/timer') {
			const redirect = NextResponse.redirect(
				new URL('/', request.nextUrl.origin),
			);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		if (
			user &&
			(pathname.startsWith('/login') ||
				pathname.startsWith('/signin'))
		) {
			const redirect = NextResponse.redirect(
				new URL('/', request.nextUrl.origin),
			);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		if (user && hasAccess && pathname.startsWith('/subscribe')) {
			const redirect = NextResponse.redirect(
				new URL('/', request.nextUrl.origin),
			);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		return supabaseResponse;
	} catch (err) {
		console.error('[middleware] updateSession failed:', err);
		const pathname = request.nextUrl.pathname;
		const isPublicPath =
			pathname === '/' ||
			pathStartsWith(pathname, PUBLIC_PATH_PREFIXES) ||
			isGoogleSiteVerificationPath(pathname);
		if (!isPublicPath && !pathname.startsWith('/api')) {
			return NextResponse.redirect(
				new URL('/signin', request.nextUrl.origin),
			);
		}
		return NextResponse.next({
			request: { headers: forwardRequestHeaders() },
		});
	}
}
