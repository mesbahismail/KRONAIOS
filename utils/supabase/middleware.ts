import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
	let supabaseResponse = NextResponse.next({
		request,
	});

	const supabase = createServerClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
		{
			cookies: {
				getAll() {
					return request.cookies.getAll();
				},
				setAll(cookiesToSet) {
					cookiesToSet.forEach((cookie) =>
						request.cookies.set(cookie.name, cookie.value),
					);
					supabaseResponse = NextResponse.next({
						request,
					});
					cookiesToSet.forEach(({ name, value, options }) =>
						supabaseResponse.cookies.set(name, value, options),
					);
				},
			},
		},
	);

	// refreshing the auth token
	const {
		data: { user },
	} = await supabase.auth.getUser();
	const pathname = request.nextUrl.pathname;

	// redirect to login if user is not logged in and not in a public page
	if (
		!user &&
		!['/signin', '/api/webhook', '/auth'].some((path) =>
			pathname.startsWith(path),
		)
	) {
		return NextResponse.redirect(new URL('/signin', request.url));
	}

	// Enforce profile completion for signed-in users (especially OAuth users without birthday).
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
			return NextResponse.redirect(new URL('/complete-profile', request.url));
		}
	}

	return supabaseResponse;
}
