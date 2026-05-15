import { createClient } from '@/utils/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Browser Supabase singleton — same instance as `createClient()` from
 * `@/utils/supabase/client` (cookie-backed SSR client). Use this or
 * `createClient()` interchangeably; do not use a separate @supabase/supabase-js
 * client here.
 */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
	get(_target, prop) {
		const client = createClient();
		const value = Reflect.get(client, prop, client);
		if (typeof value === 'function') {
			return value.bind(client);
		}
		return value;
	},
});
