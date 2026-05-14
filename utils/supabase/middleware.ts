import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function copyCookies(from: NextResponse, to: NextResponse) {
	for (const cookie of from.cookies.getAll()) {
		const { name, value, ...opts } = cookie;
		to.cookies.set(name, value, opts);
	}
}

export async function updateSession(request: NextRequest) {
	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const supabaseKey =
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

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
					// Do not call request.cookies.set — it throws on some runtimes (e.g. Edge).
					// Refresh session via response cookies only; recreate response so Set-Cookie applies.
					supabaseResponse = NextResponse.next({
						request,
					});
					for (const { name, value, options } of cookiesToSet) {
						supabaseResponse.cookies.set(name, value, options);
					}
				},
			},
		});

		const {
			data: { user },
		} = await supabase.auth.getUser();

		const pathname = request.nextUrl.pathname;
		const isPublicPath =
			pathname === '/' ||
			['/landing', '/signin', '/auth', '/login', '/about', '/terms', '/contact'].some(
				(path) => pathname.startsWith(path),
			);

		if (!user && !isPublicPath && !pathname.startsWith('/api/webhook')) {
			const redirect = NextResponse.redirect(
				new URL('/signin', request.nextUrl.origin),
			);
			copyCookies(supabaseResponse, redirect);
			return redirect;
		}

		if (user && !pathname.startsWith('/complete-profile')) {
			const { data: personal, error } = await supabase
				.from('personal')
				.select('birthday')
				.eq('user_id', user.id)
				.maybeSingle();

			const birthdayMissing = !!error || !personal?.birthday;
			const isAllowedPath =
				pathname.startsWith('/signin') || pathname.startsWith('/auth');

			if (birthdayMissing && !isAllowedPath) {
				const redirect = NextResponse.redirect(
					new URL('/complete-profile', request.nextUrl.origin),
				);
				copyCookies(supabaseResponse, redirect);
				return redirect;
			}
		}

		if (
			user &&
			(pathname === '/' ||
				pathname.startsWith('/landing') ||
				pathname.startsWith('/signin') ||
				pathname.startsWith('/login'))
		) {
			const redirect = NextResponse.redirect(
				new URL('/timer', request.nextUrl.origin),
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
