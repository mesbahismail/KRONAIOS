import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | undefined;

function createBrowserClient(): SupabaseClient {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const key = (
		process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
		process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
	)?.trim();
	if (!url || !key) {
		throw new Error(
			'Supabase browser client: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY), including in Vercel → Environment Variables.',
		);
	}
	return createClient(url, key);
}

function getBrowserClient(): SupabaseClient {
	if (!browserClient) {
		browserClient = createBrowserClient();
	}
	return browserClient;
}

/** Browser-only client; lazily created on first use so `next build` can prerender without env. */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
	get(_target, prop, _receiver) {
		const client = getBrowserClient();
		const value = Reflect.get(client, prop, client);
		if (typeof value === 'function') {
			return value.bind(client);
		}
		return value;
	},
});
