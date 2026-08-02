import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import {
	aiUsageMonthKey,
	buildAiUsageSnapshot,
	type AiUsageMeter,
} from '@/lib/ai/pricing';

/** Read this month's Krona AI spend for a user (defaults to $0 on any error). */
export async function getAiUsageForUser(
	userId: string,
	monthKey: string = aiUsageMonthKey(),
): Promise<AiUsageMeter> {
	try {
		const admin = createAdminClient();
		const { data, error } = await admin.rpc('get_ai_usage_month', {
			p_user_id: userId,
			p_month_key: monthKey,
		});
		if (error) {
			console.warn('[ai/usage] get_ai_usage_month failed:', error.message);
			return buildAiUsageSnapshot(0, { monthKey });
		}
		return buildAiUsageSnapshot(Number(data ?? 0), { monthKey });
	} catch (err) {
		console.warn('[ai/usage] get_ai_usage_month skipped:', err);
		return buildAiUsageSnapshot(0, { monthKey });
	}
}

/**
 * Record additional Krona AI spend for a user via the service-role RPC and
 * return the updated usage snapshot for that month.
 */
export async function recordAiSpendForUser(
	userId: string,
	costUsd: number,
	monthKey: string = aiUsageMonthKey(),
): Promise<AiUsageMeter> {
	const amount = Math.max(0, costUsd || 0);
	if (amount <= 0) {
		return getAiUsageForUser(userId, monthKey);
	}

	try {
		const admin = createAdminClient();
		const { data, error } = await admin.rpc('record_ai_spend', {
			p_user_id: userId,
			p_month_key: monthKey,
			p_amount_usd: amount,
		});
		if (error) {
			console.warn('[ai/usage] record_ai_spend failed:', error.message);
			return getAiUsageForUser(userId, monthKey);
		}
		return buildAiUsageSnapshot(Number(data ?? 0), { monthKey });
	} catch (err) {
		console.warn('[ai/usage] record_ai_spend skipped:', err);
		return getAiUsageForUser(userId, monthKey);
	}
}

/** JSON-safe usage payload for API responses / client meters. */
export function toAiUsageApiPayload(usage: AiUsageMeter): AiUsageMeter {
	return {
		monthKey: usage.monthKey,
		spentUsd: usage.spentUsd,
		capUsd: usage.capUsd,
		remainingUsd: usage.remainingUsd,
		percentUsed: usage.percentUsed,
		limitReached: usage.limitReached,
	};
}
