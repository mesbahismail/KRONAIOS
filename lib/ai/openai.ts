const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

export type OpenAiChatMessage =
	| { role: 'system' | 'user' | 'assistant'; content: string }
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

export async function createOpenAiChatCompletion(input: {
	messages: OpenAiChatMessage[];
	tools?: OpenAiToolDefinition[];
	model?: string;
}): Promise<{
	message: {
		role: 'assistant';
		content: string | null;
		tool_calls?: OpenAiToolCall[];
	};
}> {
	const apiKey = process.env.OPENAI_API_KEY?.trim();
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}

	const res = await fetch(OPENAI_URL, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			model: input.model ?? process.env.OPENAI_MODEL?.trim() ?? 'gpt-4o-mini',
			messages: input.messages,
			tools: input.tools,
			tool_choice: input.tools?.length ? 'auto' : undefined,
			temperature: 0.4,
		}),
	});

	if (!res.ok) {
		const text = await res.text().catch(() => '');
		throw new Error(`OpenAI error (${res.status}): ${text.slice(0, 400)}`);
	}

	const json = (await res.json()) as {
		choices?: Array<{
			message?: {
				role: 'assistant';
				content: string | null;
				tool_calls?: OpenAiToolCall[];
			};
		}>;
	};

	const message = json.choices?.[0]?.message;
	if (!message) {
		throw new Error('OpenAI returned an empty response');
	}
	return { message };
}
