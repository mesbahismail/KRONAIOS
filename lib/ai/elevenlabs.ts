import 'server-only';

const ELEVENLABS_TTS_URL = 'https://api.elevenlabs.io/v1/text-to-speech';

/** Lauren — default Krona AI voice. */
export const DEFAULT_ELEVENLABS_VOICE_ID = 'DODLEQrClDo8wCz460ld';

/** Low-latency multilingual model used for Krona AI voice replies. */
export const DEFAULT_ELEVENLABS_MODEL_ID = 'eleven_turbo_v2_5';

export type ElevenLabsServerConfig = {
	apiKey: string;
	voiceId: string;
	modelId: string;
};

/** Resolve ElevenLabs credentials + voice/model from server env. */
export function resolveServerElevenLabsConfig(): ElevenLabsServerConfig | null {
	const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
	if (!apiKey) return null;

	const voiceId =
		process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;
	const modelId =
		process.env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_ELEVENLABS_MODEL_ID;

	return { apiKey, voiceId, modelId };
}

export function isElevenLabsConfigured(): boolean {
	return Boolean(process.env.ELEVENLABS_API_KEY?.trim());
}

export type SynthesizeElevenLabsSpeechOptions = {
	/** Overrides the server-configured voice for this request only. */
	voiceId?: string;
	/** Overrides the server-configured model for this request only. */
	modelId?: string;
	stability?: number;
	similarityBoost?: number;
	style?: number;
	useSpeakerBoost?: boolean;
};

/**
 * Non-streaming ElevenLabs text-to-speech. Returns the full MP3 audio as a
 * Buffer once generation completes (no chunked/stream response).
 */
export async function synthesizeElevenLabsSpeech(
	text: string,
	options: SynthesizeElevenLabsSpeechOptions = {},
): Promise<Buffer> {
	const config = resolveServerElevenLabsConfig();
	if (!config) {
		throw new Error('ELEVENLABS_API_KEY is not configured');
	}

	const trimmed = text.trim();
	if (!trimmed) {
		throw new Error('Text to speak is required');
	}

	const voiceId = options.voiceId?.trim() || config.voiceId;
	const modelId = options.modelId?.trim() || config.modelId;

	const res = await fetch(
		`${ELEVENLABS_TTS_URL}/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
		{
			method: 'POST',
			headers: {
				'xi-api-key': config.apiKey,
				'Content-Type': 'application/json',
				Accept: 'audio/mpeg',
			},
			body: JSON.stringify({
				text: trimmed,
				model_id: modelId,
				voice_settings: {
					stability: options.stability ?? 0.5,
					similarity_boost: options.similarityBoost ?? 0.75,
					style: options.style ?? 0,
					use_speaker_boost: options.useSpeakerBoost ?? true,
				},
			}),
		},
	);

	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		throw new Error(
			`ElevenLabs TTS error (${res.status}): ${errText.slice(0, 400)}`,
		);
	}

	const arrayBuffer = await res.arrayBuffer();
	return Buffer.from(arrayBuffer);
}
