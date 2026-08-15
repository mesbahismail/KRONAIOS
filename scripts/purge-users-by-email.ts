/**
 * One-off: permanently delete Krona accounts by email (auth + public rows).
 *
 *   npx tsx scripts/purge-users-by-email.ts email1@... email2@...
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const USER_ID_TABLES = [
	'personal',
	'projects',
	'tasks',
	'notes',
	'reminders',
	'sessions',
	'work',
	'routine',
	'routine_schedule',
	'user_subscriptions',
	'daily_challenges',
	'feedback',
	'finances',
	'invoices',
	'events',
	'email_events',
	'email_preferences',
	'email_sequence_enrollments',
	'ai_usage_months',
	'ai_chat_conversations',
	'purchase_events',
	'signup_admin_notifications',
] as const;

function loadEnvFile() {
	const envPath = resolve(process.cwd(), '.env');
	const text = readFileSync(envPath, 'utf8');
	for (const line of text.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eq = trimmed.indexOf('=');
		if (eq < 1) continue;
		const key = trimmed.slice(0, eq).trim();
		let value = trimmed.slice(eq + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		if (!process.env[key]) process.env[key] = value;
	}
}

async function resolveUserIdByEmail(
	admin: SupabaseClient,
	email: string,
): Promise<{ id: string; email: string } | null> {
	const normalized = email.trim().toLowerCase();
	for (let page = 1; page <= 50; page += 1) {
		const { data, error } = await admin.auth.admin.listUsers({
			page,
			perPage: 1000,
		});
		if (error) throw new Error(error.message);
		const match = data.users.find(
			(user) => user.email?.trim().toLowerCase() === normalized,
		);
		if (match?.id) {
			return { id: match.id, email: match.email || normalized };
		}
		if (data.users.length < 1000) break;
	}
	return null;
}

async function purgeUser(admin: SupabaseClient, userId: string) {
	const { error: profileError } = await admin.from('profiles').delete().eq('id', userId);
	if (profileError) {
		console.warn('  profiles:', profileError.message);
	}
	for (const table of USER_ID_TABLES) {
		const { error } = await admin.from(table).delete().eq('user_id', userId);
		if (
			error &&
			!error.message.includes('schema cache') &&
			error.code !== '42P01' &&
			error.code !== 'PGRST205'
		) {
			console.warn(`  ${table}:`, error.message);
		}
	}
	const { error } = await admin.auth.admin.deleteUser(userId);
	if (error) throw new Error(error.message);
}

async function main() {
	loadEnvFile();
	const emails = process.argv.slice(2).map((e) => e.trim().toLowerCase()).filter(Boolean);
	if (emails.length === 0) {
		console.error('Usage: npx tsx scripts/purge-users-by-email.ts email@...');
		process.exit(1);
	}

	const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
	if (!url || !key) {
		console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
		process.exit(1);
	}

	const admin = createClient(url, key, {
		auth: { persistSession: false, autoRefreshToken: false },
	});

	for (const email of emails) {
		const found = await resolveUserIdByEmail(admin, email);
		if (!found) {
			console.log(`NOT FOUND: ${email}`);
			continue;
		}
		await purgeUser(admin, found.id);
		console.log(`DELETED: ${found.email} (${found.id})`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
