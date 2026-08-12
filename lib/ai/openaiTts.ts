import { isOpenAiConfigured } from '@/lib/ai/openai';

const OPENAI_SPEECH_URL = 'https://api.openai.com/v1/audio/speech';

/** ChatGPT-style OpenAI TTS — natural, steerable delivery. */
export const OPENAI_TTS_MODEL = 'gpt-4o-mini-tts';

export type OpenAiTtsVoiceId =
	| 'alloy'
	| 'ash'
	| 'ballad'
	| 'coral'
	| 'echo'
	| 'fable'
	| 'nova'
	| 'onyx'
	| 'sage'
	| 'shimmer'
	| 'verse'
	| 'marin'
	| 'cedar';

export type OpenAiTtsVoiceOption = {
	id: OpenAiTtsVoiceId;
	label: string;
	/** Coarse gender cue for the picker. */
	gender: 'woman' | 'man' | 'neutral';
	blurb: string;
};

/** Voices available for spoken Krona AI replies (OpenAI / ChatGPT-style). */
export const OPENAI_TTS_VOICES: OpenAiTtsVoiceOption[] = [
	{ id: 'coral', label: 'Coral', gender: 'woman', blurb: 'Warm & clear' },
	{ id: 'nova', label: 'Nova', gender: 'woman', blurb: 'Bright & friendly' },
	{ id: 'shimmer', label: 'Shimmer', gender: 'woman', blurb: 'Soft & expressive' },
	{ id: 'sage', label: 'Sage', gender: 'woman', blurb: 'Calm & steady' },
	{ id: 'ballad', label: 'Ballad', gender: 'woman', blurb: 'Melodic' },
	{ id: 'marin', label: 'Marin', gender: 'woman', blurb: 'Natural & premium' },
	{ id: 'verse', label: 'Verse', gender: 'neutral', blurb: 'Storyteller' },
	{ id: 'alloy', label: 'Alloy', gender: 'neutral', blurb: 'Balanced' },
	{ id: 'ash', label: 'Ash', gender: 'man', blurb: 'Easygoing' },
	{ id: 'echo', label: 'Echo', gender: 'man', blurb: 'Clear & mid' },
	{ id: 'onyx', label: 'Onyx', gender: 'man', blurb: 'Deep & grounded' },
	{ id: 'fable', label: 'Fable', gender: 'man', blurb: 'British accent' },
	{ id: 'cedar', label: 'Cedar', gender: 'man', blurb: 'Natural & premium' },
];

export const DEFAULT_OPENAI_TTS_VOICE: OpenAiTtsVoiceId = 'coral';

const VOICE_IDS = new Set<string>(OPENAI_TTS_VOICES.map((v) => v.id));

export function isOpenAiTtsVoiceId(value: string): value is OpenAiTtsVoiceId {
	return VOICE_IDS.has(value);
}

export function resolveOpenAiTtsVoice(
	value?: string | null,
): OpenAiTtsVoiceId {
	const trimmed = value?.trim();
	if (trimmed && isOpenAiTtsVoiceId(trimmed)) return trimmed;
	return DEFAULT_OPENAI_TTS_VOICE;
}

export function getOpenAiTtsVoiceOption(
	value?: string | null,
): OpenAiTtsVoiceOption {
	const id = resolveOpenAiTtsVoice(value);
	return (
		OPENAI_TTS_VOICES.find((v) => v.id === id) ?? OPENAI_TTS_VOICES[0]!
	);
}

/** Default delivery style — conversational assistant, not flat narration. */
export const DEFAULT_OPENAI_TTS_INSTRUCTIONS = [
	'Speak like ChatGPT Advanced Voice: a warm, natural personal assistant.',
	'Use conversational pacing, light emotion, and clear diction.',
	'Never sound robotic, monotone, or like a clipped GPS voice.',
].join(' ');

/**
 * Talk-mode delivery — agile, interactive, with natural thinking beats.
 * Used when the client passes voiceMode on /api/ai/tts.
 */
export const VOICE_MODE_OPENAI_TTS_INSTRUCTIONS = [
	'Speak like ChatGPT Advanced Voice in a live conversation: agile, warm, and interactive.',
	'Keep a lively but unhurried pace — quick enough to feel responsive, never rushed or clipped.',
	'Honor thinking fillers (“Hmm,” “Okay,” “Right,” “Let’s see”) with a brief reflective pause, then continue confidently.',
	'Use natural commas and short clauses as breath points; do not flatten the whole reply into one monotone rush.',
	'Light emotion and clear diction. Never sound robotic, like a GPS, or like reading a document aloud.',
].join(' ');

export function isOpenAiTtsConfigured(): boolean {
	return isOpenAiConfigured();
}

export type SynthesizeOpenAiSpeechOptions = {
	voice?: string;
	instructions?: string;
	model?: string;
};

/**
 * OpenAI `/v1/audio/speech` → MP3 bytes (gpt-4o-mini-tts by default).
 */
export async function synthesizeOpenAiSpeech(
	text: string,
	options: SynthesizeOpenAiSpeechOptions = {},
): Promise<Uint8Array> {
	const apiKey = process.env.OPENAI_API_KEY?.trim();
	if (!apiKey) {
		throw new Error('OPENAI_API_KEY is not configured');
	}

	const trimmed = text.trim();
	if (!trimmed) {
		throw new Error('Text to speak is required');
	}

	const voice = resolveOpenAiTtsVoice(options.voice);
	const model = options.model?.trim() || OPENAI_TTS_MODEL;
	const instructions =
		options.instructions?.trim() || DEFAULT_OPENAI_TTS_INSTRUCTIONS;

	const res = await fetch(OPENAI_SPEECH_URL, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			model,
			voice,
			input: trimmed,
			instructions,
			response_format: 'mp3',
		}),
	});

	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		throw new Error(
			`OpenAI TTS error (${res.status}): ${errText.slice(0, 400)}`,
		);
	}

	const buffer = await res.arrayBuffer();
	return new Uint8Array(buffer);
}
