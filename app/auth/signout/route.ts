import { createServerClient } from '@supabase/ssr';
import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { getAuthRedirectOrigin } from '@/utils/helpers';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
	const requestUrl = new URL(request.url);
	const origin = getAuthRedirectOrigin(requestUrl.origin);
	const destination = `${origin}/signin`;

	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const supabaseKey = (
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
	)?.trim();

	if (!supabaseUrl || !supabaseKey) {
		return NextResponse.redirect(destination);
	}

	let response = NextResponse.redirect(destination);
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
				response = NextResponse.redirect(destination);
				response.headers.set('Cache-Control', 'no-store');
				cookiesToSet.forEach(({ name, value, options }) => {
					response.cookies.set(name, value, options);
				});
			},
		},
	});

	await supabase.auth.signOut();
	revalidatePath('/', 'layout');

	return response;
}
