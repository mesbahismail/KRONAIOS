import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import {
	getAccessBlockReason,
	type SubscriptionAccessFields,
} from '@/lib/subscription';
import { acquisitionFromAppSettings } from '@/lib/acquisition';
import type { OfficeMetrics, OfficeRankItem } from '@/lib/officeMetricsTypes';

export type { OfficeMetrics, OfficeRankItem } from '@/lib/officeMetricsTypes';

const ACTIVE_WINDOW_DAYS = 28;
const TOP_N = 8;

const AGE_BUCKETS = [
	{ label: 'Under 18', min: 0, max: 17 },
	{ label: '18–24', min: 18, max: 24 },
	{ label: '25–34', min: 25, max: 34 },
	{ label: '35–44', min: 35, max: 44 },
	{ label: '45–54', min: 45, max: 54 },
	{ label: '55+', min: 55, max: 200 },
] as const;

function ageFromBirthday(birthday: string | null | undefined, now: Date): number | null {
	if (!birthday) return null;
	const birth = new Date(birthday);
	if (!Number.isFinite(birth.getTime())) return null;
	let age = now.getFullYear() - birth.getFullYear();
	const m = now.getMonth() - birth.getMonth();
	if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
	if (age < 0 || age > 120) return null;
	return age;
}

function ageBucketLabel(age: number): string {
	for (const bucket of AGE_BUCKETS) {
		if (age >= bucket.min && age <= bucket.max) return bucket.label;
	}
	return 'Unknown';
}

function normalizeLabel(raw: string | null | undefined): string | null {
	const trimmed = raw?.trim();
	if (!trimmed) return null;
	return trimmed.replace(/\s+/g, ' ');
}

function toRankItems(
	counts: Map<string, number>,
	totalForPercent: number,
	limit: number,
): OfficeRankItem[] {
	const items = [...counts.entries()]
		.map(([label, count]) => ({
			label,
			count,
			percent:
				totalForPercent > 0
					? Math.round((count / totalForPercent) * 1000) / 10
					: 0,
		}))
		.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
	return items.slice(0, limit);
}

async function countProfiles(
	admin: ReturnType<typeof createAdminClient>,
): Promise<number> {
	const { count, error } = await admin
		.from('profiles')
		.select('id', { count: 'exact', head: true });
	if (error) {
		console.warn('[office] profiles count failed:', error.message);
		return 0;
	}
	return count ?? 0;
}

async function countActiveUsers(
	admin: ReturnType<typeof createAdminClient>,
	sinceIso: string,
): Promise<number> {
	const pageSize = 1000;
	const unique = new Set<string>();
	let from = 0;

	for (;;) {
		const { data, error } = await admin
			.from('sessions')
			.select('user_id')
			.gte('started_at', sinceIso)
			.range(from, from + pageSize - 1);

		if (error) {
			console.warn('[office] active sessions query failed:', error.message);
			break;
		}
		const rows = data ?? [];
		for (const row of rows) {
			if (row.user_id) unique.add(String(row.user_id));
		}
		if (rows.length < pageSize) break;
		from += pageSize;
	}

	return unique.size;
}

async function countProUsers(
	admin: ReturnType<typeof createAdminClient>,
): Promise<number> {
	const pageSize = 1000;
	let from = 0;
	let pro = 0;

	for (;;) {
		const { data, error } = await admin
			.from('user_subscriptions')
			.select('status,trial_ends_at,current_period_end,ends_at')
			.range(from, from + pageSize - 1);

		if (error) {
			console.warn('[office] subscriptions query failed:', error.message);
			break;
		}
		const rows = (data ?? []) as SubscriptionAccessFields[];
		for (const row of rows) {
			// Paid/trial access only — exclude admin-bypass via role.
			if (getAccessBlockReason(row) === 'none') pro += 1;
		}
		if (rows.length < pageSize) break;
		from += pageSize;
	}

	return pro;
}

type PersonalDemoRow = {
	country: string | null;
	profession: string | null;
	birthday: string | null;
	app_settings?: unknown;
};

async function loadPersonalDemoRows(
	admin: ReturnType<typeof createAdminClient>,
): Promise<PersonalDemoRow[]> {
	const pageSize = 1000;
	let from = 0;
	const all: PersonalDemoRow[] = [];

	for (;;) {
		const { data, error } = await admin
			.from('personal')
			.select('country,profession,birthday,app_settings')
			.range(from, from + pageSize - 1);

		if (error) {
			console.warn('[office] personal query failed:', error.message);
			break;
		}
		const rows = (data ?? []) as PersonalDemoRow[];
		all.push(...rows);
		if (rows.length < pageSize) break;
		from += pageSize;
	}

	return all;
}

/** Aggregate Krona Office KPIs from Supabase (service role). */
export async function loadOfficeMetrics(): Promise<OfficeMetrics> {
	const admin = createAdminClient();
	const now = new Date();
	const since = new Date(now);
	since.setUTCDate(since.getUTCDate() - ACTIVE_WINDOW_DAYS);

	const [totalUsers, activeUsers, proUsers, personalRows] = await Promise.all([
		countProfiles(admin),
		countActiveUsers(admin, since.toISOString()),
		countProUsers(admin),
		loadPersonalDemoRows(admin),
	]);

	const countryCounts = new Map<string, number>();
	const jobCounts = new Map<string, number>();
	const ageCounts = new Map<string, number>();
	const acquisitionCounts = new Map<string, number>();
	let withCountry = 0;
	let withJob = 0;
	let withBirthday = 0;
	let withAcquisition = 0;

	for (const row of personalRows) {
		const country = normalizeLabel(row.country);
		if (country) {
			withCountry += 1;
			countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
		}

		const job = normalizeLabel(row.profession);
		if (job) {
			withJob += 1;
			jobCounts.set(job, (jobCounts.get(job) ?? 0) + 1);
		}

		const age = ageFromBirthday(row.birthday, now);
		if (age != null) {
			withBirthday += 1;
			const label = ageBucketLabel(age);
			ageCounts.set(label, (ageCounts.get(label) ?? 0) + 1);
		}

		const acquisition = acquisitionFromAppSettings(row.app_settings);
		const source = normalizeLabel(acquisition?.source);
		if (source) {
			withAcquisition += 1;
			acquisitionCounts.set(source, (acquisitionCounts.get(source) ?? 0) + 1);
		}
	}

	const orderedAges: OfficeRankItem[] = AGE_BUCKETS.map((bucket) => {
		const count = ageCounts.get(bucket.label) ?? 0;
		return {
			label: bucket.label,
			count,
			percent:
				withBirthday > 0 ? Math.round((count / withBirthday) * 1000) / 10 : 0,
		};
	}).filter((item) => item.count > 0);

	const proConversionPercent =
		totalUsers > 0 ? Math.round((proUsers / totalUsers) * 1000) / 10 : 0;

	return {
		generatedAt: now.toISOString(),
		totalUsers,
		activeUsers,
		activeWindowDays: ACTIVE_WINDOW_DAYS,
		proUsers,
		proConversionPercent,
		topCountries: toRankItems(countryCounts, withCountry || totalUsers, TOP_N),
		topJobs: toRankItems(jobCounts, withJob || totalUsers, TOP_N),
		topAges: orderedAges,
		topAcquisitionSources: toRankItems(
			acquisitionCounts,
			withAcquisition || totalUsers,
			TOP_N,
		),
		profileCoverage: {
			withCountry,
			withJob,
			withBirthday,
			withAcquisition,
		},
	};
}
