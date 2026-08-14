import { NextRequest } from 'next/server';
import { updateSession } from '@/utils/supabase/middleware';

export async function proxy(request: NextRequest) {
	const requestHeaders = new Headers(request.headers);
	requestHeaders.set('x-krona-pathname', request.nextUrl.pathname);
	// Next only forwards mutated request headers when passed this way.
	const requestWithPath = new NextRequest(request, {
		headers: requestHeaders,
	});
	return await updateSession(requestWithPath);
}

export const config = {
	matcher: [
		'/((?!api|_next/static|_next/image|favicon.ico|google[0-9a-f]+\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|json|mp4|webm|mov|ico|woff|woff2)$).*)',
	],
};
