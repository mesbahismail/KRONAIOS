import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | undefined;

/** Browser-only Supabase client. Call from event handlers / effects, not during SSR render. */
export function createClient(): SupabaseClient {
	if (cached) return cached;
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key =
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
	const cleanUrl = url?.trim();
	const cleanKey = key?.trim();
	if (!cleanUrl || !cleanKey) {
		throw new Error(
			'Missing NEXT_PUBLIC_SUPABASE_URL and a publishable or anon key. Add them in Vercel → Environment Variables.',
		);
	}
	try {
		const { hostname } = new URL(cleanUrl);
		if (
			process.env.NODE_ENV === 'development' &&
			!hostname.endsWith('.supabase.co')
		) {
			console.warn(
				'[supabase] NEXT_PUBLIC_SUPABASE_URL should look like https://<project-ref>.supabase.co (got hostname:',
				hostname + '). DNS errors usually mean a typo or wrong project URL.',
			);
		}
	} catch {
		throw new Error(
			`NEXT_PUBLIC_SUPABASE_URL is not a valid URL: "${cleanUrl.slice(0, 48)}…". Copy the exact Project URL from Supabase → Settings → API.`,
		);
	}
	cached = createBrowserClient(cleanUrl, cleanKey);
	return cached;
}
