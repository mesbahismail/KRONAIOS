import { NextResponse } from 'next/server';
import { isOpenAiConfigured } from '@/lib/ai/openai';
import {
	estimateOpenAiTtsCostUsd,
} from '@/lib/ai/pricing';
import {
	isOpenAiTtsConfigured,
	synthesizeOpenAiSpeech,
	resolveOpenAiTtsVoice,
	VOICE_MODE_OPENAI_TTS_INSTRUCTIONS,
} from '@/lib/ai/openaiTts';
import { canUseAiVoiceCommands } from '@/lib/ai/voiceCommandAccess';
import {
	getAiUsageForUser,
	recordAiSpendForUser,
} from '@/lib/ai/usage';
import { userIsAdmin } from '@/lib/admin';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

/** Covers a complete normal chat reply while staying below the TTS model input cap. */
const MAX_TTS_TEXT_LENGTH = 4000;

type TtsRequestBody = {
	text?: unknown;
	voice?: unknown;
	voiceId?: unknown;
	voiceMode?: unknown;
};

export async function POST(request: Request) {
	if (!isOpenAiConfigured() || !isOpenAiTtsConfigured()) {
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

	const isAdmin = userIsAdmin({ email: user.email });
	const usage = await getAiUsageForUser(user.id);
	if (!isAdmin && usage.limitReached) {
		return NextResponse.json(
			{
				error: 'Your monthly AI allowance is empty.',
				code: 'ai_spend_cap',
			},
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

	const rawVoice =
		(typeof body.voice === 'string' && body.voice.trim()) ||
		(typeof body.voiceId === 'string' && body.voiceId.trim()) ||
		undefined;
	const voice = resolveOpenAiTtsVoice(rawVoice);
	const voiceMode = body.voiceMode === true;

	try {
		const audio = await synthesizeOpenAiSpeech(text, {
			voice,
			...(voiceMode
				? { instructions: VOICE_MODE_OPENAI_TTS_INSTRUCTIONS }
				: {}),
		});
		const costUsd = estimateOpenAiTtsCostUsd(text.length);
		if (costUsd > 0) {
			void recordAiSpendForUser(user.id, costUsd).catch(() => undefined);
		}
		return new NextResponse(new Uint8Array(audio), {
			status: 200,
			headers: {
				'Content-Type': 'audio/mpeg',
				'Content-Length': String(audio.byteLength),
				'Cache-Control': 'no-store',
				'X-Krona-Voice': voice,
			},
		});
	} catch (err) {
		console.error('[ai/tts]', err);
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
