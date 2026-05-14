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
	if (!url || !key) {
		throw new Error(
			'Missing NEXT_PUBLIC_SUPABASE_URL and a publishable or anon key. Add them in Vercel → Environment Variables.',
		);
	}
	cached = createBrowserClient(url, key);
	return cached;
}
