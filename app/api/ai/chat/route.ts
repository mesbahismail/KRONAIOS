import { NextResponse } from 'next/server';
import { executeKronaAiTool } from '@/lib/ai/executeTool';
import {
	isOpenAiConfigured,
	streamOpenAiChatCompletion,
	type OpenAiChatMessage,
	type OpenAiStreamEvent,
} from '@/lib/ai/openai';
import {
	estimateOpenAiCostUsd,
	estimateOpenAiImageCostUsd,
} from '@/lib/ai/pricing';
import {
	buildKronaAiSystemPrompt,
	KRONA_AI_TOOLS,
} from '@/lib/ai/systemPrompt';
import type {
	AiChatMessageImage,
	AiChatRequestBody,
	AiChatResponseBody,
	AiChatStreamEvent,
	AiClientEffect,
	AiProjectAssignmentPrompt,
} from '@/lib/ai/types';
import {
	getAiUsageForUser,
	recordAiSpendForUser,
	toAiUsageApiPayload,
} from '@/lib/ai/usage';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';
import { fetchUserAccessContextForUser, userHasAppAccess } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';
import { extractClosingQuestion } from '@/lib/ai/spokenReply';
import {
	buildAttachedFoldersContext,
	parseAttachedProjectIds,
} from '@/lib/ai/attachContext';
import {
	buildAttachedLocalFoldersContext,
	parseAttachedLocalFolders,
} from '@/lib/ai/localAttach';
import { parseAttachedMedia } from '@/lib/ai/mediaAttach';

export const dynamic = 'force-dynamic';
/** Image generation + tool rounds can exceed the default serverless budget. */
export const maxDuration = 60;

const MAX_TOOL_ROUNDS = 6;
const MAX_HISTORY = 24;

/** Strip invented Krona deep links only — keep real public URLs and lists. */
function sanitizeAiReply(text: string): string {
	let out = text
		.replace(
			/\[([^\]]*)\]\((\/[^)]*|https?:\/\/(?:www\.)?(?:app\.)?krona\.com[^)]*)\)/gi,
			(_, label) => String(label ?? '').trim(),
		)
		.replace(/\b(?:https?:\/\/)?(?:www\.)?(?:app\.)?krona\.com\/[^\s)<]*/gi, '')
		.replace(/[ \t]+\n/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
	out = out
		.replace(/You can view (?:it |this )?(?:in Krona|in the app)[^.?!]*[.?!]/gi, '')
		.trim();
	return out || 'Done.';
}

/**
 * After tools run, the UI already presents entity rows. Rewrite the model’s
 * essay into a short assistant confirmation + “what next?”.
 */
function toAssistantPostActionReply(input: {
	modelReply: string;
	actions: string[];
	views: AiChatViewLink[];
}): string {
	const { actions, views } = input;
	let lead = '';

	if (views.length > 1) {
		lead = "Here's what you asked for.";
	} else if (views.length === 1) {
		const view = views[0];
		const name = (view.title || view.label || '').trim();
		const quoted = name ? ` “${name}”` : '';
		switch (view.kind) {
			case 'note':
				lead = `Updated${quoted}.`;
				break;
			case 'task':
				lead = `Task ready${quoted}.`;
				break;
			case 'project':
				lead = `Project ready${quoted}.`;
				break;
			case 'reminder':
				lead = `Reminder set${quoted}.`;
				break;
			case 'challenge':
				lead = `Challenge ready${quoted}.`;
				break;
			case 'routine':
				lead = 'Routine updated.';
				break;
			default:
				lead = name ? `Done —${quoted}.` : 'Done.';
		}
	} else if (actions.length) {
		const summary = actions[0] ?? '';
		const named = summary.match(/"([^"]+)"/)?.[1];
		if (/generat/i.test(summary) && /image/i.test(summary)) {
			lead = "Here's the image.";
		} else if (/append/i.test(summary) && named) {
			lead = `Added that to “${named}”.`;
		} else if (/creat/i.test(summary) && named) {
			lead = `Created “${named}”.`;
		} else if (/remind/i.test(summary) && named) {
			lead = `Reminder set — “${named}”.`;
		} else if (named) {
			lead = `Done — “${named}”.`;
		} else {
			lead = 'Done.';
		}
	} else {
		const sanitized = sanitizeAiReply(input.modelReply);
		const first =
			sanitized
				.split(/(?<=[.!?])\s+/)
				.find((s) => s.trim())
				?.trim() || 'Done.';
		lead = first.length <= 110 ? first : 'Done.';
	}

	lead = lead.replace(/\s+/g, ' ').trim();
	if (/what should i do next/i.test(lead)) return lead;

	const question = extractClosingQuestion(sanitizeAiReply(input.modelReply));
	if (question && !/what should i do next/i.test(question)) {
		return `${lead}\n${question}`;
	}
	return `${lead}\nWhat should I do next?`;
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
	const historyLimit = body.voiceMode === true ? 10 : MAX_HISTORY;
	const messages = incoming
		.filter(
			(m) =>
				(m.role === 'user' || m.role === 'assistant') &&
				typeof m.content === 'string' &&
				m.content.trim(),
		)
		.slice(-historyLimit)
		.map((m) => ({ role: m.role, content: m.content.trim() }));

	if (!messages.length || messages[messages.length - 1]?.role !== 'user') {
		return NextResponse.json(
			{ error: 'Send at least one user message.' },
			{ status: 400 },
		);
	}

	const { data: personal } = await supabase
		.from('personal')
		.select('app_settings, profession, country, work_hours_target_daily')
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
	const voiceMode = body.voiceMode === true;
	const workHoursRaw = personal?.work_hours_target_daily;
	const workHoursTargetDaily =
		typeof workHoursRaw === 'number'
			? workHoursRaw
			: typeof workHoursRaw === 'string'
				? Number(workHoursRaw)
				: null;

	const attachedProjectIds = parseAttachedProjectIds(body.context);
	const attachedFoldersContext = attachedProjectIds.length
		? await buildAttachedFoldersContext(supabase, user.id, attachedProjectIds)
		: '';
	const attachedLocalFolders = parseAttachedLocalFolders(body.context);
	const attachedLocalContext = attachedLocalFolders.length
		? buildAttachedLocalFoldersContext(attachedLocalFolders)
		: '';
	const attachedMedia = parseAttachedMedia(body.context);
	const localDate =
		typeof body.context?.localDate === 'string' &&
		/^\d{4}-\d{2}-\d{2}$/.test(body.context.localDate)
			? body.context.localDate
			: new Date().toISOString().slice(0, 10);
	const mediaParts = attachedMedia.flatMap((media) => [
		{
			type: 'text' as const,
			text: `Attached image "${media.name}":`,
		},
		...media.images.map((url) => ({
			type: 'image_url' as const,
			image_url: { url, detail: 'auto' as const },
		})),
	]);

	const conversationMessages: OpenAiChatMessage[] = messages.map(
		(message, index) => {
			const isLastUserMessage =
				index === messages.length - 1 && message.role === 'user';
			if (!isLastUserMessage || !mediaParts.length) return message;
			return {
				role: 'user',
				content: [{ type: 'text', text: message.content }, ...mediaParts],
			};
		},
	);

	const openaiMessages: OpenAiChatMessage[] = [
		{
			role: 'system',
			content: buildKronaAiSystemPrompt({
				preferences,
				tone: settings.ai?.tone,
				today: localDate,
				attachedFoldersContext,
				attachedLocalContext,
				voiceMode,
				userProfile: {
					profession: personal?.profession,
					country: personal?.country,
					workHoursTargetDaily: Number.isFinite(workHoursTargetDaily)
						? workHoursTargetDaily
						: null,
				},
			}),
		},
		...conversationMessages,
	];

	const actions: string[] = [];
	const views: AiChatViewLink[] = [];
	const effects: AiClientEffect[] = [];
	const generatedImages: AiChatMessageImage[] = [];
	let projectAssignment: AiProjectAssignmentPrompt | undefined;
	let latestPreferences = preferences;
	let pendingCostUsd = 0;
	let pendingPromptTokens = 0;
	let pendingCompletionTokens = 0;

	const mergeView = (view: AiChatViewLink) => {
		const exists = views.some(
			(v) => v.href === view.href && v.kind === view.kind,
		);
		if (!exists) views.push(view);
	};

	/** Persist any cost accrued so far and refresh the usage snapshot. */
	const finalizeUsage = async (): Promise<void> => {
		if (pendingCostUsd > 0 || pendingPromptTokens || pendingCompletionTokens) {
			usage = await recordAiSpendForUser(user.id, pendingCostUsd, {
				promptTokens: pendingPromptTokens,
				completionTokens: pendingCompletionTokens,
			});
			pendingCostUsd = 0;
			pendingPromptTokens = 0;
			pendingCompletionTokens = 0;
		}
	};

	const isAbortError = (err: unknown) =>
		(typeof DOMException !== 'undefined' &&
			err instanceof DOMException &&
			err.name === 'AbortError') ||
		(err instanceof Error && err.name === 'AbortError');

	const encoder = new TextEncoder();
	const stream = new ReadableStream({
		async start(controller) {
			const send = (event: AiChatStreamEvent) => {
				if (request.signal.aborted) return;
				controller.enqueue(
					encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
				);
			};
			const finishPayload = (): Omit<
				AiChatResponseBody,
				'error' | 'code' | 'reply'
			> => ({
				actions: actions.length ? actions : undefined,
				views: views.length ? views : undefined,
				effects: effects.length ? effects : undefined,
				preferences: latestPreferences || undefined,
				usage: toAiUsageApiPayload(usage),
				projectAssignment,
				images: generatedImages.length ? generatedImages : undefined,
			});

			/** Failed generate_image calls this request only (not across chat turns). */
			let imageGenFailures = 0;
			try {
				for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
					if (request.signal.aborted) {
						throw new DOMException('Aborted', 'AbortError');
					}
					let roundIsTools = false;
					let streamedThisRound = false;
					let doneEvent: Extract<OpenAiStreamEvent, { type: 'done' }> | null =
						null;

					for await (const event of streamOpenAiChatCompletion({
						messages: openaiMessages,
						tools: KRONA_AI_TOOLS,
						signal: request.signal,
						...(voiceMode
							? {
									maxTokens: 280,
									temperature: 0.5,
								}
							: {}),
					})) {
						if (event.type === 'tools') {
							roundIsTools = true;
						} else if (event.type === 'text') {
							if (
								!roundIsTools &&
								!actions.length &&
								!views.length &&
								!projectAssignment
							) {
								streamedThisRound = true;
								send({ type: 'delta', text: event.text });
							}
						} else if (event.type === 'done') {
							doneEvent = event;
						}
					}

					if (!doneEvent) {
						throw new Error('OpenAI returned an empty response');
					}

					const { message, usage: roundUsage, model } = doneEvent;

					pendingCostUsd += estimateOpenAiCostUsd({
						model,
						promptTokens: roundUsage.promptTokens,
						completionTokens: roundUsage.completionTokens,
					});
					pendingPromptTokens += roundUsage.promptTokens ?? 0;
					pendingCompletionTokens += roundUsage.completionTokens ?? 0;

					const toolCalls = message.tool_calls ?? [];
					if (!toolCalls.length) {
						await finalizeUsage();
						const raw = (message.content ?? '').trim() || 'Done.';
						const reply = projectAssignment
							? `Created “${projectAssignment.taskName}”.\nWould you like to assign it to a project?`
							: actions.length || views.length
								? toAssistantPostActionReply({
										modelReply: raw,
										actions,
										views,
									})
								: sanitizeAiReply(raw);
						if (!streamedThisRound) {
							send({ type: 'delta', text: reply });
						}
						send({
							type: 'meta',
							reply,
							...finishPayload(),
						});
						send({ type: 'done' });
						return;
					}

					openaiMessages.push({
						role: 'assistant',
						content: message.content,
						tool_calls: toolCalls,
					});

					for (const call of toolCalls) {
						if (request.signal.aborted) {
							throw new DOMException('Aborted', 'AbortError');
						}
						const result =
							call.function.name === 'generate_image' &&
							imageGenFailures >= 2
								? {
										ok: false as const,
										summary:
											'Image generation already failed twice this turn. Stop retrying. Deliver the ad copy in text and ask if they want a different concept.',
										data: {
											image_failed: true,
											reason: 'max_retries',
										},
									}
								: await executeKronaAiTool({
										db: supabase,
										userId: user.id,
										email: user.email,
										name: call.function.name,
										argsJson: call.function.arguments,
										today: localDate,
									});
						if (
							call.function.name === 'generate_image' &&
							!result.ok
						) {
							imageGenFailures += 1;
						}
						if (result.ok) actions.push(result.summary);
						if (result.ok && result.view) mergeView(result.view);
						if (result.ok && result.views) {
							for (const v of result.views) mergeView(v);
						}
						if (result.ok && result.effects?.length) {
							effects.push(...result.effects);
						}
						if (result.ok && result.image?.src) {
							generatedImages.push(result.image);
							pendingCostUsd += estimateOpenAiImageCostUsd();
						}
						if (
							call.function.name === 'create_task' &&
							result.ok &&
							result.data &&
							typeof result.data === 'object'
						) {
							const task = result.data as {
								id?: unknown;
								name?: unknown;
								project_id?: unknown;
							};
							if (
								typeof task.id === 'string' &&
								typeof task.name === 'string' &&
								!task.project_id
							) {
								const { data: projects } = await supabase
									.from('projects')
									.select('id, name')
									.eq('user_id', user.id)
									.order('updated_at', { ascending: false })
									.limit(12);
								projectAssignment = {
									taskId: task.id,
									taskName: task.name,
									projects: (projects ?? []).map((project) => ({
										id: project.id,
										name: project.name,
									})),
								};
							}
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
							content: JSON.stringify(
								result.image
									? {
											ok: result.ok,
											summary: result.summary,
											image: {
												name: result.image.name,
												shown_in_ui: true,
											},
										}
									: result,
							),
						});
					}
				}

				await finalizeUsage();
				const reply =
					'I ran several actions but need another message to continue. What should I do next?';
				send({ type: 'delta', text: reply });
				send({
					type: 'meta',
					reply,
					...finishPayload(),
				});
				send({ type: 'done' });
			} catch (err) {
				await finalizeUsage().catch(() => undefined);
				if (isAbortError(err) || request.signal.aborted) return;
				console.error('[ai/chat]', err);
				try {
					send({
						type: 'error',
						error:
							err instanceof Error
								? err.message
								: 'Krona AI could not complete that request.',
					});
				} catch {
					/* stream already closed */
				}
			} finally {
				try {
					controller.close();
				} catch {
					/* already closed */
				}
			}
		},
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream; charset=utf-8',
			'Cache-Control': 'no-cache, no-transform',
			Connection: 'keep-alive',
			'X-Accel-Buffering': 'no',
		},
	});
}
