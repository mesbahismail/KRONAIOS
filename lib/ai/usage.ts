import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import {
	aiUsageMonthKey,
	buildAiUsageSnapshot,
	type AiUsageMeter,
} from '@/lib/ai/pricing';

type UsageDetailRow = {
	spent_usd: number | string | null;
	prompt_tokens: number | string | null;
	completion_tokens: number | string | null;
};

function snapshotFromDetail(
	row: UsageDetailRow | undefined,
	monthKey: string,
): AiUsageMeter {
	return buildAiUsageSnapshot(Number(row?.spent_usd ?? 0), {
		monthKey,
		promptTokens: Number(row?.prompt_tokens ?? 0),
		completionTokens: Number(row?.completion_tokens ?? 0),
	});
}

/** Read this month's Krona AI spend for a user (defaults to $0 on any error). */
export async function getAiUsageForUser(
	userId: string,
	monthKey: string = aiUsageMonthKey(),
): Promise<AiUsageMeter> {
	try {
		const admin = createAdminClient();
		const detail = await admin.rpc('get_ai_usage_month_detail', {
			p_user_id: userId,
			p_month_key: monthKey,
		});
		if (!detail.error) {
			const rows = (detail.data ?? []) as UsageDetailRow[];
			return snapshotFromDetail(rows[0], monthKey);
		}

		console.warn(
			'[ai/usage] get_ai_usage_month_detail unavailable; token meter will stay at 0 until migration 20260805190000_ai_usage_tokens.sql is applied:',
			detail.error.message,
		);

		// Token columns not deployed yet — fall back to spend-only accounting.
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
 * Record additional Krona AI spend (and token consumption) for a user via the
 * service-role RPC and return the updated usage snapshot for that month.
 */
export async function recordAiSpendForUser(
	userId: string,
	costUsd: number,
	options: {
		promptTokens?: number;
		completionTokens?: number;
		monthKey?: string;
	} = {},
): Promise<AiUsageMeter> {
	const monthKey = options.monthKey ?? aiUsageMonthKey();
	const amount = Math.max(0, costUsd || 0);
	const promptTokens = Math.max(0, Math.round(options.promptTokens ?? 0));
	const completionTokens = Math.max(
		0,
		Math.round(options.completionTokens ?? 0),
	);
	if (amount <= 0 && promptTokens <= 0 && completionTokens <= 0) {
		return getAiUsageForUser(userId, monthKey);
	}

	try {
		const admin = createAdminClient();
		const recorded = await admin.rpc('record_ai_usage', {
			p_user_id: userId,
			p_month_key: monthKey,
			p_amount_usd: amount,
			p_prompt_tokens: promptTokens,
			p_completion_tokens: completionTokens,
		});
		if (!recorded.error) {
			const rows = (recorded.data ?? []) as UsageDetailRow[];
			return snapshotFromDetail(rows[0], monthKey);
		}

		console.warn(
			'[ai/usage] record_ai_usage unavailable; tokens are not persisted until migration 20260805190000_ai_usage_tokens.sql is applied:',
			recorded.error.message,
		);

		// Token columns not deployed yet — fall back to spend-only accounting.
		const { data, error } = await admin.rpc('record_ai_spend', {
			p_user_id: userId,
			p_month_key: monthKey,
			p_amount_usd: amount,
		});
		if (error) {
			console.warn('[ai/usage] record_ai_spend failed:', error.message);
			return getAiUsageForUser(userId, monthKey);
		}
		// Include this request's tokens in the response even when the DB cannot
		// store them yet (page reload still shows 0 until the migration runs).
		return buildAiUsageSnapshot(Number(data ?? 0), {
			monthKey,
			promptTokens,
			completionTokens,
		});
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
		promptTokens: usage.promptTokens,
		completionTokens: usage.completionTokens,
		totalTokens: usage.totalTokens,
		capTokens: usage.capTokens,
		remainingTokens: usage.remainingTokens,
	};
}
