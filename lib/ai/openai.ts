const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

export type OpenAiContentPart =
	| { type: 'text'; text: string }
	| { type: 'image_url'; image_url: { url: string; detail?: 'low' | 'high' | 'auto' } };

export type OpenAiChatMessage =
	| {
			role: 'system' | 'user' | 'assistant';
			content: string | OpenAiContentPart[];
	  }
	| {
			role: 'assistant';
			content: string | null;
			tool_calls: OpenAiToolCall[];
	  }
	| { role: 'tool'; tool_call_id: string; content: string };

export type OpenAiToolCall = {
	id: string;
	type: 'function';
	function: { name: string; arguments: string };
};

export type OpenAiToolDefinition = {
	type: 'function';
	function: {
		name: string;
		description: string;
		parameters: Record<string, unknown>;
	};
};

export function isOpenAiConfigured(): boolean {
	return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export type OpenAiUsage = {
	promptTokens: number;
	completionTokens: number;
	totalTokens: number;
};

type OpenAiCompletionInput = {
	messages: OpenAiChatMessage[];
	tools?: OpenAiToolDefinition[];
	model?: string;
	/** Cap completion length (Talk mode uses a lower cap for snappier replies). */
	maxTokens?: number;
	temperature?: number;
	signal?: AbortSignal;
};

export type OpenAiAssistantMessage = {
	role: 'assistant';
	content: string | null;
	tool_calls?: OpenAiToolCall[];
};

export type OpenAiStreamEvent =
	| { type: 'text'; text: string }
	| { type: 'tools' }
	| {
			type: 'done';
			message: OpenAiAssistantMessage;
			usage: OpenAiUsage;
			model: string;
	  };

export async function createOpenAiChatCompletion(input: OpenAiCompletionInput): Promise<{
	message: OpenAiAssistantMessage;
	usage: OpenAiUsage;
	model: string;
}> {
	const apiKey = process.env.OPENAI_API_KEY?.trim();
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}

	const requestedModel =
		input.model ?? process.env.OPENAI_MODEL?.trim() ?? 'gpt-4o-mini';

	const res = await fetch(OPENAI_URL, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
		},
		signal: input.signal,
		body: JSON.stringify({
			model: requestedModel,
			messages: input.messages,
			tools: input.tools,
			tool_choice: input.tools?.length ? 'auto' : undefined,
			temperature: input.temperature ?? 0.4,
			...(typeof input.maxTokens === 'number' && input.maxTokens > 0
				? { max_tokens: input.maxTokens }
				: {}),
		}),
	});

	if (!res.ok) {
		const text = await res.text().catch(() => '');
		throw new Error(`OpenAI error (${res.status}): ${text.slice(0, 400)}`);
	}

	const json = (await res.json()) as {
		model?: string;
		choices?: Array<{
			message?: {
				role: 'assistant';
				content: string | null;
				tool_calls?: OpenAiToolCall[];
			};
		}>;
		usage?: {
			prompt_tokens?: number;
			completion_tokens?: number;
			total_tokens?: number;
		};
	};

	const message = json.choices?.[0]?.message;
	if (!message) {
		throw new Error('OpenAI returned an empty response');
	}

	const usage: OpenAiUsage = {
		promptTokens: json.usage?.prompt_tokens ?? 0,
		completionTokens: json.usage?.completion_tokens ?? 0,
		totalTokens: json.usage?.total_tokens ?? 0,
	};

	return { message, usage, model: json.model ?? requestedModel };
}

type OpenAiStreamChunk = {
	model?: string;
	choices?: Array<{
		delta?: {
			content?: string | null;
			tool_calls?: Array<{
				index?: number;
				id?: string;
				type?: string;
				function?: { name?: string; arguments?: string };
			}>;
		};
	}>;
	usage?: {
		prompt_tokens?: number;
		completion_tokens?: number;
		total_tokens?: number;
	};
};

function parseOpenAiSseLine(line: string): OpenAiStreamChunk | null {
	const trimmed = line.trim();
	if (!trimmed.startsWith('data:')) return null;
	const data = trimmed.slice(5).trim();
	if (!data || data === '[DONE]') return null;
	try {
		return JSON.parse(data) as OpenAiStreamChunk;
	} catch {
		return null;
	}
}

async function* readOpenAiSse(
	body: ReadableStream<Uint8Array>,
	signal?: AbortSignal,
): AsyncGenerator<OpenAiStreamChunk> {
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	const flushLines = function* (chunk: string, isFinal: boolean) {
		buffer += chunk;
		const lines = buffer.split('\n');
		if (!isFinal) {
			buffer = lines.pop() ?? '';
		} else {
			buffer = '';
		}
		for (const line of lines) {
			const parsed = parseOpenAiSseLine(line);
			if (parsed) yield parsed;
		}
	};
	try {
		while (true) {
			if (signal?.aborted) {
				throw new DOMException('Aborted', 'AbortError');
			}
			const { done, value } = await reader.read();
			if (done) {
				// OpenAI sends usage on the final SSE event — flush any trailing
				// buffer so that chunk is not dropped when the stream ends
				// without a trailing newline.
				yield* flushLines(decoder.decode(), true);
				break;
			}
			yield* flushLines(decoder.decode(value, { stream: true }), false);
		}
	} finally {
		reader.releaseLock();
	}
}

/** Rough token estimate when a stream omits usage (chars ≈ 4 tokens). */
function estimateTokensFromText(text: string): number {
	const trimmed = text.trim();
	if (!trimmed) return 0;
	return Math.max(1, Math.ceil(trimmed.length / 4));
}

function estimatePromptTokensFromMessages(messages: OpenAiChatMessage[]): number {
	let chars = 0;
	for (const message of messages) {
		if (typeof message.content === 'string') {
			chars += message.content.length;
		} else if (Array.isArray(message.content)) {
			for (const part of message.content) {
				if (part.type === 'text') chars += part.text.length;
				else chars += 1_000;
			}
		}
		if ('tool_calls' in message && Array.isArray(message.tool_calls)) {
			for (const call of message.tool_calls) {
				chars += call.function.name.length + call.function.arguments.length;
			}
		}
	}
	return Math.max(1, Math.ceil(chars / 4));
}

/** Stream a chat completion. Yields text deltas, then a final done event. */
export async function* streamOpenAiChatCompletion(
	input: OpenAiCompletionInput,
): AsyncGenerator<OpenAiStreamEvent> {
	const apiKey = process.env.OPENAI_API_KEY?.trim();
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}

	const requestedModel =
		input.model ?? process.env.OPENAI_MODEL?.trim() ?? 'gpt-4o-mini';

	const res = await fetch(OPENAI_URL, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
		},
		signal: input.signal,
		body: JSON.stringify({
			model: requestedModel,
			stream: true,
			stream_options: { include_usage: true },
			messages: input.messages,
			tools: input.tools,
			tool_choice: input.tools?.length ? 'auto' : undefined,
			temperature: input.temperature ?? 0.4,
			...(typeof input.maxTokens === 'number' && input.maxTokens > 0
				? { max_tokens: input.maxTokens }
				: {}),
		}),
	});

	if (!res.ok || !res.body) {
		const text = await res.text().catch(() => '');
		throw new Error(`OpenAI error (${res.status}): ${text.slice(0, 400)}`);
	}

	const toolAcc = new Map<
		number,
		{ id: string; name: string; arguments: string }
	>();
	let content = '';
	let model = requestedModel;
	let usage: OpenAiUsage = {
		promptTokens: 0,
		completionTokens: 0,
		totalTokens: 0,
	};
	let emittedTools = false;

	for await (const chunk of readOpenAiSse(res.body, input.signal)) {
		if (chunk.model) model = chunk.model;
		if (chunk.usage) {
			usage = {
				promptTokens: chunk.usage.prompt_tokens ?? 0,
				completionTokens: chunk.usage.completion_tokens ?? 0,
				totalTokens: chunk.usage.total_tokens ?? 0,
			};
		}
		const delta = chunk.choices?.[0]?.delta;
		if (!delta) continue;
		if (Array.isArray(delta.tool_calls) && delta.tool_calls.length) {
			if (!emittedTools) {
				emittedTools = true;
				yield { type: 'tools' };
			}
			for (const call of delta.tool_calls) {
				const index = typeof call.index === 'number' ? call.index : 0;
				const current = toolAcc.get(index) ?? {
					id: '',
					name: '',
					arguments: '',
				};
				if (typeof call.id === 'string' && call.id) current.id = call.id;
				if (call.function?.name) current.name += call.function.name;
				if (typeof call.function?.arguments === 'string') {
					current.arguments += call.function.arguments;
				}
				toolAcc.set(index, current);
			}
		}
		if (typeof delta.content === 'string' && delta.content && !emittedTools) {
			content += delta.content;
			yield { type: 'text', text: delta.content };
		}
	}

	const tool_calls: OpenAiToolCall[] = [...toolAcc.entries()]
		.sort((a, b) => a[0] - b[0])
		.filter(([, call]) => call.id && call.name)
		.map(([, call]) => ({
			id: call.id,
			type: 'function',
			function: { name: call.name, arguments: call.arguments },
		}));

	// stream_options.include_usage should always populate this; if the final
	// usage chunk was lost, estimate so monthly metering still moves.
	if (
		usage.totalTokens <= 0 &&
		(content.trim() || tool_calls.length > 0)
	) {
		const promptTokens = estimatePromptTokensFromMessages(input.messages);
		const toolChars = tool_calls.reduce(
			(sum, call) =>
				sum + call.function.name.length + call.function.arguments.length,
			0,
		);
		const completionTokens = Math.max(
			1,
			estimateTokensFromText(content) + Math.ceil(toolChars / 4),
		);
		usage = {
			promptTokens,
			completionTokens,
			totalTokens: promptTokens + completionTokens,
		};
		console.warn(
			'[ai/openai] stream finished without usage; estimated tokens',
			usage,
		);
	}

	yield {
		type: 'done',
		message: {
			role: 'assistant',
			content: content || null,
			...(tool_calls.length ? { tool_calls } : {}),
		},
		usage,
		model,
	};
}
