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

export async function createOpenAiChatCompletion(input: {
	messages: OpenAiChatMessage[];
	tools?: OpenAiToolDefinition[];
	model?: string;
	/** Cap completion length (Talk mode uses a lower cap for snappier replies). */
	maxTokens?: number;
	temperature?: number;
}): Promise<{
	message: {
		role: 'assistant';
		content: string | null;
		tool_calls?: OpenAiToolCall[];
	};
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
