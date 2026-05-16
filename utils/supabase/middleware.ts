import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function copyCookies(from: NextResponse, to: NextResponse) {
	for (const cookie of from.cookies.getAll()) {
		const { name, value, ...opts } = cookie;
		to.cookies.set(name, value, opts);
	}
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

			if (error) {
				console.warn('[middleware] personal row lookup failed:', error.message);
			} else {
				const meta = user.user_metadata as Record<string, unknown> | undefined;
				const metaBirth =
					typeof meta?.birth_date === 'string' &&
					/^\d{4}-\d{2}-\d{2}$/.test(meta.birth_date);
				const birthdayMissing = !personal?.birthday && !metaBirth;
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
