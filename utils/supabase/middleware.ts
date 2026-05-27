import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
	hasAppAccess,
	isPostCheckoutReturn,
	subscriptionBypassEnabled,
} from '@/lib/subscription';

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

		let hasAccess = subscriptionBypassEnabled();

		if (user && !hasAccess) {
			const { data: subscription, error: subError } = await supabase
				.from('user_subscriptions')
				.select('status,trial_ends_at,current_period_end,ends_at')
				.eq('user_id', user.id)
				.maybeSingle();

			if (subError) {
				console.warn(
					'[middleware] subscription lookup failed:',
					subError.message,
				);
			} else {
				hasAccess = hasAppAccess(subscription);
			}
		}

		if (user && !pathname.startsWith('/complete-profile')) {
			const { data: personal, error } = await supabase
				.from('personal')
				.select('birthday')
				.eq('user_id', user.id)
				.maybeSingle();

			if (error) {
				console.warn('[middleware] personal row lookup failed:', error.message);
			} else {
				const meta = user.user_metadata as Record<string, unknown> | undefined;
				const metaBirth =
					typeof meta?.birth_date === 'string' &&
					/^\d{4}-\d{2}-\d{2}$/.test(meta.birth_date);
				const birthdayMissing = !personal?.birthday && !metaBirth;
				const profileExempt = pathStartsWith(pathname, [
					'/signin',
					'/auth',
					'/subscribe',
				]);

				if (birthdayMissing && !profileExempt) {
					const redirect = NextResponse.redirect(
						new URL('/complete-profile', request.nextUrl.origin),
					);
					copyCookies(supabaseResponse, redirect);
					return redirect;
				}
			}
		}

		const postCheckoutReturn = isPostCheckoutReturn(
			pathname,
			request.nextUrl.search,
		);

		if (
			user &&
			!hasAccess &&
			!pathStartsWith(pathname, SUBSCRIPTION_EXEMPT_PREFIXES) &&
			!postCheckoutReturn
		) {
			const redirect = NextResponse.redirect(
				new URL('/subscribe', request.nextUrl.origin),
			);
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
			(pathname.startsWith('/landing') ||
				pathname.startsWith('/login') ||
				pathname.startsWith('/signin'))
		) {
			const destination = hasAccess ? '/' : '/subscribe';
			const redirect = NextResponse.redirect(
				new URL(destination, request.nextUrl.origin),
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
