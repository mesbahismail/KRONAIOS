import type { AiClientEffect } from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';

const QUESTION_MAX_CHARS = 220;

function cleanSpoken(text: string): string {
	return text
		.replace(/```[\w-]*\s*/g, '')
		.replace(/```/g, '')
		.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
		.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
		.replace(/(^|\s)#{1,6}\s+/g, '$1')
		.replace(/[*_~`]/g, '')
		.replace(/(^|\s)[•\-]\s+/g, '$1')
		.replace(/\s*\n+\s*/g, ' ')
		.replace(/\s{2,}/g, ' ')
		.trim();
}

/**
 * Pull the last real question from a reply (e.g. “Would you like me to…?”).
 * Used so Lauren speaks the offer, not only a generic closer.
 */
export function extractClosingQuestion(reply: string): string | null {
	const cleaned = cleanSpoken(reply);
	if (!cleaned.includes('?')) return null;

	const matches = cleaned.match(/[^.!?]*\?/g);
	if (!matches?.length) return null;

	for (let i = matches.length - 1; i >= 0; i -= 1) {
		const q = matches[i]?.trim() ?? '';
		if (q.length < 10 || q.length > QUESTION_MAX_CHARS) continue;
		// Skip tiny rhetorical fragments.
		if (/^(huh|right|ok|okay)\?$/i.test(q)) continue;
		return q;
	}
	return null;
}

/**
 * Speak the complete assistant reply. Visual action cards may supplement the
 * answer, but they must not replace or truncate what the user hears.
 */
export function buildSpokenAssistantLine(input: {
	reply: string;
	actions?: string[];
	views?: AiChatViewLink[];
	effects?: AiClientEffect[];
	/** Retained for call-site compatibility; delivery style is handled by TTS. */
	voiceMode?: boolean;
}): string {
	return cleanSpoken(input.reply) || 'Okay.';
}
