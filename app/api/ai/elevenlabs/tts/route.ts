import { NextResponse } from 'next/server';
import {
	isElevenLabsConfigured,
	synthesizeElevenLabsSpeech,
} from '@/lib/ai/elevenlabs';
import { canUseAiVoiceCommands } from '@/lib/ai/voiceCommandAccess';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_TTS_TEXT_LENGTH = 1200;

type TtsRequestBody = {
	text?: unknown;
	voiceId?: unknown;
};

export async function POST(request: Request) {
	if (!isElevenLabsConfigured()) {
		return NextResponse.json(
			{ error: 'Krona AI voice is not configured on the server.' },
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

	if (!canUseAiVoiceCommands(user.email)) {
		return NextResponse.json(
			{ error: 'Voice commands are not available on this account yet.' },
			{ status: 403 },
		);
	}

	const rate = checkRateLimit(
		`ai-tts:${user.id}:${clientIpFromRequest(request)}`,
		{ limit: 60, windowMs: 60 * 60 * 1000 },
	);
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many voice requests. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
		);
	}

	let body: TtsRequestBody;
	try {
		body = (await request.json()) as TtsRequestBody;
	} catch {
		return NextResponse.json(
			{ error: 'Invalid request body' },
			{ status: 400 },
		);
	}

	const text = typeof body.text === 'string' ? body.text.trim() : '';
	if (!text) {
		return NextResponse.json({ error: 'Text is required.' }, { status: 400 });
	}
	if (text.length > MAX_TTS_TEXT_LENGTH) {
		return NextResponse.json(
			{ error: `Text is too long (max ${MAX_TTS_TEXT_LENGTH} characters).` },
			{ status: 400 },
		);
	}
	const voiceId =
		typeof body.voiceId === 'string' && body.voiceId.trim()
			? body.voiceId.trim()
			: undefined;

	try {
		const audio = await synthesizeElevenLabsSpeech(text, { voiceId });
		return new NextResponse(new Uint8Array(audio), {
			status: 200,
			headers: {
				'Content-Type': 'audio/mpeg',
				'Content-Length': String(audio.byteLength),
				'Cache-Control': 'no-store',
			},
		});
	} catch (err) {
		console.error('[ai/elevenlabs/tts]', err);
		return NextResponse.json(
			{
				error:
					err instanceof Error
						? err.message
						: 'Krona AI voice could not synthesize that reply.',
			},
			{ status: 500 },
		);
	}
}
