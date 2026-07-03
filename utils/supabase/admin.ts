import 'server-only';
import { createClient } from '@supabase/supabase-js';

/** Service-role client for webhooks and other trusted server writes. */
export function createAdminClient() {
	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

	if (!supabaseUrl || !serviceKey) {
		throw new Error(
			'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY',
		);
	}

	return createClient(supabaseUrl, serviceKey, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
}
