import { getAuthCallbackURL as buildAuthCallbackURL } from '@/utils/helpers';

/** Absolute callback URL for the current request (magic link, OAuth, signup confirm). */
export async function getAuthCallbackURL(): Promise<string> {
	try {
		const { headers } = await import('next/headers');
		const h = await headers();
		const host = h.get('x-forwarded-host') ?? h.get('host');
		if (host) {
			const protoHeader = h.get('x-forwarded-proto');
			const proto =
				protoHeader?.split(',')[0]?.trim() ||
				(host.includes('localhost') ? 'http' : 'https');
			const requestOrigin = `${proto}://${host}`.replace(/\/+$/, '');
			return buildAuthCallbackURL(requestOrigin);
		}
	} catch {
		/* headers() unavailable outside a request */
	}

	return buildAuthCallbackURL();
}
