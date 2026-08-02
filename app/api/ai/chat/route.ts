import { NextResponse } from 'next/server';
import { executeKronaAiTool } from '@/lib/ai/executeTool';
import {
	createOpenAiChatCompletion,
	isOpenAiConfigured,
	type OpenAiChatMessage,
} from '@/lib/ai/openai';
import {
	buildKronaAiSystemPrompt,
	KRONA_AI_TOOLS,
} from '@/lib/ai/systemPrompt';
import type { AiChatRequestBody, AiChatResponseBody } from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_TOOL_ROUNDS = 6;
const MAX_HISTORY = 24;

export async function POST(request: Request) {
	if (!isOpenAiConfigured()) {
		return NextResponse.json(
			{
				error:
					'Krona AI is not configured. Set OPENAI_API_KEY on the server.',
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
	const allowed =
		userIsAdmin({ email: access.email, role: access.role }) ||
		userHasAppAccess(access);
	if (!allowed) {
		return NextResponse.json(
			{ error: 'Krona AI is a Pro feature.', code: 'premium_required' },
			{ status: 403 },
		);
	}

	const rate = checkRateLimit(`ai-chat:${user.id}:${clientIpFromRequest(request)}`, {
		limit: 60,
		windowMs: 60 * 60 * 1000,
	});
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many AI requests. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
		);
	}

	let body: AiChatRequestBody;
	try {
		body = (await request.json()) as AiChatRequestBody;
	} catch {
		return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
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
	let latestPreferences = preferences;

	try {
		for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
			const { message } = await createOpenAiChatCompletion({
				messages: openaiMessages,
				tools: KRONA_AI_TOOLS,
			});

			const toolCalls = message.tool_calls ?? [];
			if (!toolCalls.length) {
				const reply = (message.content ?? '').trim() || 'Done.';
				return NextResponse.json({
					reply,
					actions: actions.length ? actions : undefined,
					views: views.length ? views : undefined,
					preferences: latestPreferences || undefined,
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
				if (result.ok && result.view) {
					const exists = views.some(
						(v) => v.href === result.view!.href && v.kind === result.view!.kind,
					);
					if (!exists) views.push(result.view);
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

		return NextResponse.json({
			reply:
				'I ran several actions but need another message to continue. What should I do next?',
			actions: actions.length ? actions : undefined,
			views: views.length ? views : undefined,
			preferences: latestPreferences || undefined,
		} satisfies AiChatResponseBody);
	} catch (err) {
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
