import { NextResponse } from 'next/server';
import {
	createOpenAiChatCompletion,
	isOpenAiConfigured,
} from '@/lib/ai/openai';
import { estimateOpenAiCostUsd } from '@/lib/ai/pricing';
import {
	getAiUsageForUser,
	recordAiSpendForUser,
	toAiUsageApiPayload,
} from '@/lib/ai/usage';
import { fetchUserAccessContextForUser, userHasAppAccess } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_CHARS = 4000;

type RefineBody = {
	text?: unknown;
};

export async function POST(request: Request) {
	if (!isOpenAiConfigured()) {
		return NextResponse.json(
			{ error: 'AI is not configured.' },
			{ status: 503 },
		);
	}

	const supabase = await createClient();
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	const isAdmin = userIsAdmin({ email: access.email, role: access.role });
	const allowed = isAdmin || userHasAppAccess(access);
	if (!allowed) {
		return NextResponse.json(
			{ error: 'Pro required', code: 'premium_required' },
			{ status: 403 },
		);
	}

	const rate = checkRateLimit(
		`ai-refine:${user.id}:${clientIpFromRequest(request)}`,
		{ limit: 60, windowMs: 60 * 60 * 1000 },
	);
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many refine requests. Try again later.' },
			{ status: 429 },
		);
	}

	let body: RefineBody;
	try {
		body = (await request.json()) as RefineBody;
	} catch {
		return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
	}

	const text = typeof body.text === 'string' ? body.text.trim() : '';
	if (text.length < 2) {
		return NextResponse.json({ error: 'Select more text to refine.' }, { status: 400 });
	}
	if (text.length > MAX_CHARS) {
		return NextResponse.json(
			{ error: `Selection is too long (max ${MAX_CHARS} characters).` },
			{ status: 400 },
		);
	}

	const usage = await getAiUsageForUser(user.id);
	if (!isAdmin && usage.limitReached) {
		return NextResponse.json(
			{
				error: 'Your monthly AI allowance is empty.',
				code: 'ai_spend_cap',
				usage: toAiUsageApiPayload(usage),
			},
			{ status: 403 },
		);
	}

	try {
		const { message, usage: roundUsage, model } =
			await createOpenAiChatCompletion({
				messages: [
					{
						role: 'system',
						content: [
							'You are a light proofreader for selected text in a personal notes app (like Grammarly).',
							'Only fix: grammar, spelling, punctuation, commas, capitalization, and awkward wording.',
							'Remove clear repetitiveness when the same idea is restated unnecessarily.',
							'Do NOT rewrite, restructure, rephrase for style, add ideas, or change meaning.',
							'Keep the same language, voice, bullet/list structure, and line breaks.',
							'If the text is already fine, return it unchanged.',
							'Do not add a title, preface, quotes, markdown fences, or explanation.',
							'Reply with ONLY the corrected text.',
						].join(' '),
					},
					{ role: 'user', content: text },
				],
			});

		const costUsd = estimateOpenAiCostUsd({
			model,
			promptTokens: roundUsage.promptTokens,
			completionTokens: roundUsage.completionTokens,
		});
		let nextUsage = usage;
		if (
			costUsd > 0 ||
			roundUsage.promptTokens > 0 ||
			roundUsage.completionTokens > 0
		) {
			nextUsage = await recordAiSpendForUser(user.id, costUsd, {
				promptTokens: roundUsage.promptTokens,
				completionTokens: roundUsage.completionTokens,
			});
		}

		const refined = (message.content ?? '').trim();
		if (!refined) {
			return NextResponse.json(
				{ error: 'Could not refine that text.' },
				{ status: 502 },
			);
		}

		return NextResponse.json({
			text: refined,
			usage: toAiUsageApiPayload(nextUsage),
		});
	} catch (err) {
		console.error('[ai/refine-text]', err);
		return NextResponse.json(
			{ error: 'Could not refine that text.' },
			{ status: 502 },
		);
	}
}
