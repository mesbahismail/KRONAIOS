const OPENAI_IMAGES_URL = 'https://api.openai.com/v1/images/generations';

export const OPENAI_IMAGE_MODEL = 'dall-e-3';

function friendlyImageError(status: number, body: string): string {
	const text = body.toLowerCase();
	if (
		text.includes('content_policy') ||
		text.includes('safety') ||
		text.includes('moderation') ||
		text.includes('rejected')
	) {
		return 'That image was blocked by content rules. Try a more generic scene with no logos, brand marks, real people, or celebrity likeness.';
	}
	if (status === 401 || status === 403 || text.includes('billing') || text.includes('insufficient_quota')) {
		return 'Image generation is not available on this OpenAI account right now (access or billing).';
	}
	if (status === 429 || text.includes('rate_limit')) {
		return 'Image generation is rate-limited. Wait a moment and try again.';
	}
	if (status >= 500) {
		return 'The image service had a temporary error. Try again in a moment.';
	}
	const compact = body.replace(/\s+/g, ' ').trim().slice(0, 160);
	return compact || `Image API ${status}`;
}

export async function createOpenAiImage(input: {
	prompt: string;
}): Promise<{ dataUrl: string; revisedPrompt?: string }> {
	const apiKey = process.env.OPENAI_API_KEY?.trim();
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}
	const prompt = input.prompt.trim().slice(0, 1000);
	if (!prompt) {
		throw new Error('Image prompt is empty');
	}

	const res = await fetch(OPENAI_IMAGES_URL, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			model: OPENAI_IMAGE_MODEL,
			prompt,
			size: '1024x1024',
			response_format: 'b64_json',
			n: 1,
		}),
	});
	if (!res.ok) {
		const err = await res.text();
		throw new Error(friendlyImageError(res.status, err));
	}
	const json = (await res.json()) as {
		data?: Array<{ b64_json?: string; revised_prompt?: string }>;
	};
	const b64 = json.data?.[0]?.b64_json;
	if (!b64) {
		throw new Error('Image API returned no image');
	}
	return {
		dataUrl: `data:image/png;base64,${b64}`,
		revisedPrompt: json.data?.[0]?.revised_prompt,
	};
}
