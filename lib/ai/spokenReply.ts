import type { AiClientEffect } from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';

const SHORT_REPLY_MAX_CHARS = 140;
const SHORT_REPLY_MAX_WORDS = 28;

function cleanForSpeech(text: string): string {
	return text
		.replace(/^#{1,6}\s+/gm, '')
		.replace(/\*\*([^*]+)\*\*/g, '$1')
		.replace(/__([^_]+)__/g, '$1')
		.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
		.replace(/^[ \t]*[-*+]\s+/gm, '')
		.replace(/`([^`]+)`/g, '$1')
		.replace(/\s*\n+\s*/g, ' ')
		.replace(/\s{2,}/g, ' ')
		.trim();
}

function looksLikeListOrDump(text: string): boolean {
	const lines = text
		.split(/\n/)
		.map((line) => line.trim())
		.filter(Boolean);
	if (lines.length >= 3) return true;
	const bulletLines = lines.filter((line) =>
		/^([-*•]|\d+[.)])\s+/.test(line),
	).length;
	return bulletLines >= 2;
}

/**
 * Lauren should confirm, not recite. Chat still shows the full reply;
 * spoken audio is a short assistant line.
 */
export function buildSpokenAssistantLine(input: {
	reply: string;
	actions?: string[];
	views?: AiChatViewLink[];
	effects?: AiClientEffect[];
}): string {
	const reply = input.reply.trim();
	const views = input.views ?? [];
	const actions = input.actions ?? [];
	const effects = input.effects ?? [];

	const hasNavigate = effects.some((effect) => effect.type === 'navigate');
	const hasTheme = effects.some((effect) => effect.type === 'theme');

	if (hasNavigate && hasTheme) {
		return 'Done — I updated that and opened it for you.';
	}
	if (hasNavigate) return 'On it — taking you there.';
	if (hasTheme) return 'Done — theme updated.';

	if (views.length > 1 || (views.length === 0 && looksLikeListOrDump(reply))) {
		return "Here's the list you asked for.";
	}

	if (views.length === 1) {
		switch (views[0]?.kind) {
			case 'project':
				return 'I did that — check out your project.';
			case 'task':
				return 'I did that — check out the task.';
			case 'note':
				return 'I did that — check out the note.';
			case 'reminder':
				return 'I did that — check out the reminder.';
			case 'challenge':
				return 'I did that — check out the challenge.';
			case 'routine':
				return 'I did that — check out your routine.';
			default:
				return 'I did that — check it out.';
		}
	}

	if (actions.length > 0) return 'Done — check it out.';

	const cleaned = cleanForSpeech(reply);
	if (!cleaned) return 'Done.';

	const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
	if (
		cleaned.length <= SHORT_REPLY_MAX_CHARS &&
		wordCount <= SHORT_REPLY_MAX_WORDS
	) {
		return cleaned;
	}

	return 'All set — check the chat for the details.';
}
