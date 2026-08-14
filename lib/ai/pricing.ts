/**
 * Krona AI cost tracking. We only call OpenAI's gpt-4o-mini today, so pricing
 * is kept simple and centralized here; extend PRICING_PER_MODEL if more
 * models are added.
 */

/** Hard monthly spend cap per user, in USD, across all Krona AI features. */
export const AI_MONTHLY_SPEND_CAP_USD = 3;

export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

type ModelPricing = {
	/** USD per 1,000,000 input (prompt) tokens. */
	inputPerMillion: number;
	/** USD per 1,000,000 output (completion) tokens. */
	outputPerMillion: number;
};

const PRICING_PER_MODEL: Record<string, ModelPricing> = {
	'gpt-4o-mini': { inputPerMillion: 0.15, outputPerMillion: 0.6 },
};

function resolveModelPricing(model: string): ModelPricing {
	return PRICING_PER_MODEL[model] ?? PRICING_PER_MODEL[DEFAULT_OPENAI_MODEL];
}

/** Estimate USD cost for a completion given token usage. */
export function estimateOpenAiCostUsd(input: {
	model?: string;
	promptTokens: number;
	completionTokens: number;
}): number {
	const pricing = resolveModelPricing(input.model ?? DEFAULT_OPENAI_MODEL);
	const promptTokens = Math.max(0, input.promptTokens || 0);
	const completionTokens = Math.max(0, input.completionTokens || 0);

	const cost =
		(promptTokens / 1_000_000) * pricing.inputPerMillion +
		(completionTokens / 1_000_000) * pricing.outputPerMillion;

	return Math.round(cost * 1_000_000) / 1_000_000;
}

/**
 * Assumed prompt/completion split when converting a dollar budget into a token
 * allowance. Krona turns carry large tool/context prompts and short replies.
 */
const BUDGET_PROMPT_SHARE = 0.8;

/** How many tokens a dollar budget buys at the blended prompt/completion rate. */
export function estimateTokensForBudgetUsd(
	usd: number,
	model: string = DEFAULT_OPENAI_MODEL,
): number {
	const pricing = resolveModelPricing(model);
	const perMillion =
		BUDGET_PROMPT_SHARE * pricing.inputPerMillion +
		(1 - BUDGET_PROMPT_SHARE) * pricing.outputPerMillion;
	if (perMillion <= 0) return 0;
	return Math.max(
		0,
		Math.round((Math.max(0, usd || 0) / perMillion) * 1_000_000),
	);
}

/**
 * Rough USD estimate for OpenAI speech (`gpt-4o-mini-tts` / tts-class).
 * Billed roughly like ~$15 per 1M characters for budgeting against the cap.
 */
export function estimateOpenAiTtsCostUsd(characterCount: number): number {
	const chars = Math.max(0, characterCount || 0);
	const cost = (chars / 1_000_000) * 15;
	return Math.round(cost * 1_000_000) / 1_000_000;
}

/** dall-e-3 standard 1024×1024. */
export function estimateOpenAiImageCostUsd(): number {
	return 0.04;
}

/** UTC month key (e.g. "2026-08") used to bucket AI spend per user. */
export function aiUsageMonthKey(date: Date = new Date()): string {
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, '0');
	return `${year}-${month}`;
}

export type AiUsageMeter = {
	monthKey: string;
	spentUsd: number;
	capUsd: number;
	remainingUsd: number;
	percentUsed: number;
	limitReached: boolean;
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
	/** Tokens the monthly cap buys at the blended model rate. */
	capTokens: number;
	/** Tokens the remaining budget still buys. */
	remainingTokens: number;
};

/** Build a normalized usage snapshot from a raw spend total. */
export function buildAiUsageSnapshot(
	spentUsd: number,
	options: {
		capUsd?: number;
		monthKey?: string;
		promptTokens?: number;
		completionTokens?: number;
	} = {},
): AiUsageMeter {
	const capUsd = options.capUsd ?? AI_MONTHLY_SPEND_CAP_USD;
	const monthKey = options.monthKey ?? aiUsageMonthKey();
	const safeSpent = Math.max(0, spentUsd || 0);
	const remainingUsd = Math.max(0, Math.round((capUsd - safeSpent) * 1e6) / 1e6);
	const promptTokens = Math.max(0, Math.round(options.promptTokens ?? 0));
	const completionTokens = Math.max(
		0,
		Math.round(options.completionTokens ?? 0),
	);
	const totalTokens = promptTokens + completionTokens;
	const capTokens = estimateTokensForBudgetUsd(capUsd);
	const remainingTokensFromSpend = estimateTokensForBudgetUsd(remainingUsd);
	// Prefer real token burn for the meter when we have counts; otherwise fall
	// back to the USD→token budget conversion.
	const remainingTokens =
		totalTokens > 0
			? Math.max(0, capTokens - totalTokens)
			: remainingTokensFromSpend;
	const percentUsed =
		totalTokens > 0 && capTokens > 0
			? Math.min(100, Math.round((totalTokens / capTokens) * 1000) / 10)
			: capUsd > 0
				? Math.min(100, Math.round((safeSpent / capUsd) * 1000) / 10)
				: 0;

	return {
		monthKey,
		spentUsd: Math.round(safeSpent * 1e6) / 1e6,
		capUsd,
		remainingUsd,
		percentUsed,
		// Hard gate stays USD-based (matches API spend cap checks).
		limitReached: safeSpent >= capUsd,
		promptTokens,
		completionTokens,
		totalTokens,
		capTokens,
		remainingTokens,
	};
}
