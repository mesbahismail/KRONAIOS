/** Shared helpers for Krona AI voice / wake-word. */

export const DEFAULT_AI_ASSISTANT_NAME = 'Krona';

export function normalizeSpeechText(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^\p{L}\p{N}\s]/gu, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

export function resolveAssistantName(name?: string | null): string {
	const trimmed = name?.trim();
	return trimmed || DEFAULT_AI_ASSISTANT_NAME;
}

/** Wake phrases derived from the assistant name, e.g. "hey carmen". */
export function buildWakePhrases(assistantName: string): string[] {
	const name = normalizeSpeechText(assistantName);
	if (!name) return [];
	return [`hey ${name}`, `hi ${name}`, `okay ${name}`, `ok ${name}`, name];
}

/**
 * If transcript contains a wake phrase, return the remaining command
 * (empty string when only the wake word was spoken).
 */
export function matchWakeCommand(
	transcript: string,
	assistantName: string,
): { matched: true; command: string } | { matched: false } {
	const normalized = normalizeSpeechText(transcript);
	if (!normalized) return { matched: false };
	const phrases = buildWakePhrases(assistantName).sort(
		(a, b) => b.length - a.length,
	);
	for (const phrase of phrases) {
		if (normalized === phrase) {
			return { matched: true, command: '' };
		}
		if (normalized.startsWith(`${phrase} `)) {
			return {
				matched: true,
				command: normalized.slice(phrase.length).trim(),
			};
		}
		// Wake word somewhere mid-utterance: take text after it.
		const idx = normalized.indexOf(` ${phrase} `);
		if (idx >= 0) {
			return {
				matched: true,
				command: normalized.slice(idx + phrase.length + 2).trim(),
			};
		}
		if (normalized.endsWith(` ${phrase}`)) {
			return { matched: true, command: '' };
		}
	}
	return { matched: false };
}

export function getSpeechRecognitionCtor():
	| (new () => {
			continuous: boolean;
			interimResults: boolean;
			lang: string;
			start: () => void;
			stop: () => void;
			abort: () => void;
			onresult: ((event: {
				resultIndex: number;
				results: ArrayLike<{
					isFinal: boolean;
					0?: { transcript: string };
				}>;
			}) => void) | null;
			onerror: ((event?: { error?: string }) => void) | null;
			onend: (() => void) | null;
	  })
	| null {
	if (typeof window === 'undefined') return null;
	const w = window as unknown as {
		SpeechRecognition?: new () => never;
		webkitSpeechRecognition?: new () => never;
	};
	return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as
		| (new () => {
				continuous: boolean;
				interimResults: boolean;
				lang: string;
				start: () => void;
				stop: () => void;
				abort: () => void;
				onresult: ((event: {
					resultIndex: number;
					results: ArrayLike<{
						isFinal: boolean;
						0?: { transcript: string };
					}>;
				}) => void) | null;
				onerror: ((event?: { error?: string }) => void) | null;
				onend: (() => void) | null;
		  })
		| null;
}
