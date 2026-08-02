import type { AiClientEffect } from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';

const CONVO_SPEAK_MAX_CHARS = 320;

function cleanSpoken(text: string): string {
	return text
		.replace(/\s*\n+\s*/g, ' ')
		.replace(/\s{2,}/g, ' ')
		.trim();
}

/**
 * Lauren speech:
 * - Action / result turns → short confirm + “what next?”
 * - Pure conversation → speak the reply (capped), no forced productivity closer
 */
export function buildSpokenAssistantLine(input: {
	reply: string;
	actions?: string[];
	views?: AiChatViewLink[];
	effects?: AiClientEffect[];
}): string {
	const views = input.views ?? [];
	const actions = input.actions ?? [];
	const effects = input.effects ?? [];

	const hasNavigate = effects.some((effect) => effect.type === 'navigate');
	const hasTheme = effects.some((effect) => effect.type === 'theme');
	const isActionTurn =
		hasNavigate || hasTheme || views.length > 0 || actions.length > 0;

	if (!isActionTurn) {
		const cleaned = cleanSpoken(input.reply);
		if (!cleaned) return 'Okay.';
		if (cleaned.length <= CONVO_SPEAK_MAX_CHARS) return cleaned;
		// Prefer cutting on a sentence boundary so Lauren doesn’t trail off mid-thought.
		const cut = cleaned.slice(0, CONVO_SPEAK_MAX_CHARS);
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

	if (/what should i do next/i.test(lead)) return lead;
	return `${lead} What should I do next?`;
}
