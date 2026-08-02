import { NextResponse } from 'next/server';
import { executeKronaAiTool } from '@/lib/ai/executeTool';
import {
	createOpenAiChatCompletion,
	isOpenAiConfigured,
	type OpenAiChatMessage,
} from '@/lib/ai/openai';
import { estimateOpenAiCostUsd } from '@/lib/ai/pricing';
import {
	buildKronaAiSystemPrompt,
	KRONA_AI_TOOLS,
} from '@/lib/ai/systemPrompt';
import type {
	AiChatRequestBody,
	AiChatResponseBody,
	AiClientEffect,
} from '@/lib/ai/types';
import { getAiUsageForUser, recordAiSpendForUser, toAiUsageApiPayload } from '@/lib/ai/usage';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';
import { fetchUserAccessContextForUser, userHasAppAccess } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_TOOL_ROUNDS = 6;
const MAX_HISTORY = 24;

/** Strip invented markdown/URL links — the app uses entity rows instead. */
function sanitizeAiReply(text: string): string {
	let out = text
		.replace(/\[([^\]]*)\]\((https?:\/\/[^)]+|\/[^)]*)\)/gi, (_, label) => {
			const l = String(label ?? '').trim();
			if (!l || /^(here|link|this|click here|open|view)$/i.test(l)) return '';
			return l;
		})
		.replace(/https?:\/\/[^\s)<]+/gi, '')
		.replace(/\b(?:app\.)?krona\.com\/[^\s)<]*/gi, '')
		.replace(/[ \t]+\n/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.replace(/[ \t]{2,}/g, ' ')
		.replace(/\s+([.,!?])/g, '$1')
		.trim();
	out = out.replace(/You can view[^.?!]*[.?!]/gi, '').trim();
	return out || 'Done.';
}

export async function POST(request: Request) {
	if (!isOpenAiConfigured()) {
		return NextResponse.json(
			{
				error: 'Krona AI is not configured. Set OPENAI_API_KEY on the server.',
			} satisfies AiChatResponseBody,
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
			{ error: 'Krona AI is a Pro feature.', code: 'premium_required' },
			{ status: 403 },
		);
	}

	const rate = checkRateLimit(
		`ai-chat:${user.id}:${clientIpFromRequest(request)}`,
		{
			limit: 60,
			windowMs: 60 * 60 * 1000,
		},
	);
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many AI requests. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
		);
	}

	// Admins bypass the monthly spend cap; everyone else is gated on it.
	let usage = await getAiUsageForUser(user.id);
	if (!isAdmin && usage.limitReached) {
		return NextResponse.json(
			{
				error:
					'Krona AI has reached its monthly usage cap for your account. It resumes next month.',
				code: 'ai_spend_cap',
				usage: toAiUsageApiPayload(usage),
			} satisfies AiChatResponseBody,
			{ status: 403 },
		);
	}

	let body: AiChatRequestBody;
	try {
		body = (await request.json()) as AiChatRequestBody;
	} catch {
		return NextResponse.json(
			{ error: 'Invalid request body' },
			{ status: 400 },
		);
	}

	const incoming = Array.isArray(body.messages) ? body.messages : [];
	const messages = incoming
		.filter(
			(m) =>
				(m.role === 'user' || m.role === 'assistant') &&
				typeof m.content === 'string' &&
				m.content.trim(),
		)
		.slice(-MAX_HISTORY)
		.map((m) => ({ role: m.role, content: m.content.trim() }));

	if (!messages.length || messages[messages.length - 1]?.role !== 'user') {
		return NextResponse.json(
			{ error: 'Send at least one user message.' },
			{ status: 400 },
		);
	}

	const { data: personal } = await supabase
		.from('personal')
		.select('app_settings')
		.eq('user_id', user.id)
		.maybeSingle();
	const settings =
		personal?.app_settings && typeof personal.app_settings === 'object'
			? (personal.app_settings as {
					ai?: { preferences?: string; tone?: 'concise' | 'detailed' };
				})
			: {};
	const preferences =
		(typeof body.preferences === 'string' && body.preferences.trim()) ||
		settings.ai?.preferences ||
		'';

	const openaiMessages: OpenAiChatMessage[] = [
		{
			role: 'system',
			content: buildKronaAiSystemPrompt({
				preferences,
				tone: settings.ai?.tone,
				today: new Date().toISOString().slice(0, 10),
			}),
		},
		...messages,
	];

	const actions: string[] = [];
	const views: AiChatViewLink[] = [];
	const effects: AiClientEffect[] = [];
	let latestPreferences = preferences;
	let pendingCostUsd = 0;

	const mergeView = (view: AiChatViewLink) => {
		const exists = views.some(
			(v) => v.href === view.href && v.kind === view.kind,
		);
		if (!exists) views.push(view);
	};

	/** Persist any cost accrued so far and refresh the usage snapshot. */
	const finalizeUsage = async (): Promise<void> => {
		if (pendingCostUsd > 0) {
			usage = await recordAiSpendForUser(user.id, pendingCostUsd);
			pendingCostUsd = 0;
		}
	};

	try {
		for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
			const { message, usage: roundUsage, model } =
				await createOpenAiChatCompletion({
					messages: openaiMessages,
					tools: KRONA_AI_TOOLS,
				});

			pendingCostUsd += estimateOpenAiCostUsd({
				model,
				promptTokens: roundUsage.promptTokens,
				completionTokens: roundUsage.completionTokens,
			});

			const toolCalls = message.tool_calls ?? [];
			if (!toolCalls.length) {
				await finalizeUsage();
				const reply = sanitizeAiReply(
					(message.content ?? '').trim() || 'Done.',
				);
				return NextResponse.json({
					reply,
					actions: actions.length ? actions : undefined,
					views: views.length ? views : undefined,
					effects: effects.length ? effects : undefined,
					preferences: latestPreferences || undefined,
					usage: toAiUsageApiPayload(usage),
				} satisfies AiChatResponseBody);
			}

			openaiMessages.push({
				role: 'assistant',
				content: message.content,
				tool_calls: toolCalls,
			});

			for (const call of toolCalls) {
				const result = await executeKronaAiTool({
					db: supabase,
					userId: user.id,
					email: user.email,
					name: call.function.name,
					argsJson: call.function.arguments,
				});
				if (result.ok) actions.push(result.summary);
				if (result.ok && result.view) mergeView(result.view);
				if (result.ok && result.views) {
					for (const v of result.views) mergeView(v);
				}
				if (result.ok && result.effects?.length) {
					effects.push(...result.effects);
				}
				if (
					call.function.name === 'remember_preference' &&
					result.ok &&
					result.data &&
					typeof result.data === 'object' &&
					'preferences' in result.data
				) {
					latestPreferences = String(
						(result.data as { preferences?: string }).preferences ?? '',
					);
				}
				openaiMessages.push({
					role: 'tool',
					tool_call_id: call.id,
					content: JSON.stringify(result),
				});
			}
		}

		await finalizeUsage();
		return NextResponse.json({
			reply:
				'I ran several actions but need another message to continue. What should I do next?',
			actions: actions.length ? actions : undefined,
			views: views.length ? views : undefined,
			effects: effects.length ? effects : undefined,
			preferences: latestPreferences || undefined,
			usage: toAiUsageApiPayload(usage),
		} satisfies AiChatResponseBody);
	} catch (err) {
		await finalizeUsage().catch(() => undefined);
		console.error('[ai/chat]', err);
		return NextResponse.json(
			{
				error:
					err instanceof Error
						? err.message
						: 'Krona AI could not complete that request.',
			},
			{ status: 500 },
		);
	}
}
