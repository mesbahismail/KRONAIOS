import { type NextRequest } from 'next/server';
import { updateSession } from '@/utils/supabase/middleware';

export async function proxy(request: NextRequest) {
	return await updateSession(request);
}

export const config = {
	matcher: [
		'/((?!api|_next/static|_next/image|favicon.ico|google[0-9a-f]+\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|json|mp4|webm|mov|ico|woff|woff2)$).*)',
	],
};
