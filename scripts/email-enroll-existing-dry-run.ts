/**
 * Dry-run-safe helper for future backfills.
 * Does NOT run automatically. Invoke manually with --execute after reviewing output.
 *
 * Example:
 *   npx tsx scripts/email-enroll-existing-dry-run.ts
 *   npx tsx scripts/email-enroll-existing-dry-run.ts --execute
 */
import { createClient } from '@supabase/supabase-js';

async function main() {
	const execute = process.argv.includes('--execute');
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!url || !key) {
		console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
		process.exit(1);
	}

	const admin = createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false },
	});

	const { data: users, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
	if (error) {
		console.error(error.message);
		process.exit(1);
	}

	console.log(`Users scanned: ${users.users.length}`);
	console.log(`Mode: ${execute ? 'EXECUTE' : 'DRY-RUN'}`);
	console.log(
		'This script only prints candidates. Wire enrollInNewUserOnboarding deliberately if needed.',
	);
	console.log('No enrollments performed by default.');
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
