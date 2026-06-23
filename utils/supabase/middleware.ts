import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import {
	ACCESS_CACHE_COOKIE,
	ACCESS_CACHE_TTL_MS,
	decodeAccessCache,
	encodeAccessCache,
	encodeProfileCompleteCookie,
	PROFILE_COMPLETE_COOKIE,
	readProfileCompleteCookie,
} from '@/lib/middlewareAccessCache';
import { hasBirthday } from '@/lib/profileBirthday';
import { getAccessBlockReason, isPostCheckoutReturn } from '@/lib/subscription';
import {
	isPremiumAppPath,
	premiumFeatureKeyFromPath,
} from '@/lib/premiumFeatures';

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
	response.cookies.set(ACCESS_CACHE_COOKIE, encodeAccessCache({ uid: userId, ...flags }), {
		httpOnly: true,
		sameSite: 'lax',
		path: '/',
		maxAge: Math.ceil(ACCESS_CACHE_TTL_MS / 1000),
	});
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

const SUBSCRIPTION_EXEMPT_PREFIXES = [
	'/subscribe',
	'/complete-profile',
	'/signin',
	'/auth',
] as const;

function pathStartsWith(pathname: string, prefixes: readonly string[]) {
	return prefixes.some((prefix) => pathname.startsWith(prefix));
}

export async function updateSession(request: NextRequest) {
	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const supabaseKey = (
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
	)?.trim();

	if (!supabaseUrl || !supabaseKey) {
		console.error(
			'[middleware] Missing NEXT_PUBLIC_SUPABASE_URL or publishable/anon key — set them in Vercel env.',
		);
		return NextResponse.next({ request });
	}

	let supabaseResponse = NextResponse.next({
		request,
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
					supabaseResponse = NextResponse.next({ request });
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
			pathStartsWith(pathname, PUBLIC_PATH_PREFIXES);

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

			if (cachedAccess && cachedAccess.uid === user.id) {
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

			const requestHeaders = new Headers(request.headers);
			setAccessHeaders(requestHeaders, { hasAccess, isAdmin, profileComplete });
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

		const postCheckoutReturn = isPostCheckoutReturn(
			pathname,
			request.nextUrl.search,
		);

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
				new URL('/', request.nextUrl.origin),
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
				]);

				if (!birthdayMissing) {
					profileComplete = true;
					attachAccessCacheCookies(supabaseResponse, user.id, {
						hasAccess,
						isAdmin,
						profileComplete: true,
					});
				} else if (!profileExempt) {
					const redirect = NextResponse.redirect(
						new URL('/complete-profile', request.nextUrl.origin),
					);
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
		return NextResponse.next({ request });
	}
}
