import type { AiClientEffect } from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';

const CONVO_SPEAK_MAX_CHARS = 360;
const VOICE_CONVO_SPEAK_MAX_CHARS = 220;
const QUESTION_MAX_CHARS = 220;

function cleanSpoken(text: string): string {
	return text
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

function withClosingQuestion(lead: string, reply: string): string {
	const question = extractClosingQuestion(reply);
	const base = lead.replace(/\s+/g, ' ').trim();
	if (!question) {
		if (/what should i do next/i.test(base)) return base;
		return `${base} What should I do next?`;
	}
	if (base.toLowerCase().includes(question.toLowerCase())) return base;
	if (/what should i do next/i.test(question)) {
		return /what should i do next/i.test(base) ? base : `${base} ${question}`;
	}
	return `${base} ${question}`;
}

/**
 * Lauren speech:
 * - Action / result turns → short confirm + the reply’s closing question (or “what next?”)
 * - Pure conversation → speak the reply; if truncated, keep the closing question
 */
export function buildSpokenAssistantLine(input: {
	reply: string;
	actions?: string[];
	views?: AiChatViewLink[];
	effects?: AiClientEffect[];
	/** Talk mode — keep spoken lines shorter and punchier. */
	voiceMode?: boolean;
}): string {
	const views = input.views ?? [];
	const actions = input.actions ?? [];
	const effects = input.effects ?? [];
	const maxChars = input.voiceMode
		? VOICE_CONVO_SPEAK_MAX_CHARS
		: CONVO_SPEAK_MAX_CHARS;

	const hasNavigate = effects.some((effect) => effect.type === 'navigate');
	const hasTheme = effects.some((effect) => effect.type === 'theme');
	const isActionTurn =
		hasNavigate || hasTheme || views.length > 0 || actions.length > 0;

	if (!isActionTurn) {
		const cleaned = cleanSpoken(input.reply);
		if (!cleaned) return 'Okay.';
		const question = extractClosingQuestion(cleaned);
		if (cleaned.length <= maxChars) return cleaned;

		if (question) {
			const before = cleaned
				.slice(0, Math.max(0, cleaned.toLowerCase().lastIndexOf(question.toLowerCase())))
				.trim();
			const opener =
				before
					.split(/(?<=[.!?])\s+/)
					.map((s) => s.trim())
					.find(Boolean) || "Here's what I've got.";
			const spokenOpener =
				opener.length <= 120 ? opener : "Here's what I've got.";
			return withClosingQuestion(spokenOpener, question);
		}

		const cut = cleaned.slice(0, maxChars);
		const lastStop = Math.max(
			cut.lastIndexOf('. '),
			cut.lastIndexOf('? '),
			cut.lastIndexOf('! '),
		);
		if (lastStop > 80) return cut.slice(0, lastStop + 1).trim();
		return `${cut.trim()}…`;
	}

	let lead: string;
	if (hasNavigate && hasTheme) {
		lead = 'Done — updated and opened for you.';
	} else if (hasNavigate) {
		lead = 'Taking you there now.';
	} else if (hasTheme) {
		lead = 'Theme updated.';
	} else if (views.length > 1) {
		lead = "Here's what you asked for.";
	} else if (views.length === 1) {
		switch (views[0]?.kind) {
			case 'project':
				lead = 'Project is ready — take a look.';
				break;
			case 'task':
				lead = 'Task is ready — take a look.';
				break;
			case 'note':
				lead = 'Note updated — take a look.';
				break;
			case 'reminder':
				lead = 'Reminder set — take a look.';
				break;
			case 'challenge':
				lead = 'Challenge is ready — take a look.';
				break;
			case 'routine':
				lead = 'Routine updated — take a look.';
				break;
			default:
				lead = 'Done — take a look.';
		}
	} else {
		lead = 'Done — take a look.';
	}

	return withClosingQuestion(lead, input.reply);
}
