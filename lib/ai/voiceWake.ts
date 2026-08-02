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

/** Wake phrases derived from the assistant name, e.g. "hey carmen".
 * Always includes “hey krona” so the product wake phrase works even with a custom name.
 */
export function buildWakePhrases(assistantName: string): string[] {
	const names = new Set<string>();
	const primary = normalizeSpeechText(assistantName);
	const krona = normalizeSpeechText(DEFAULT_AI_ASSISTANT_NAME);
	if (primary) names.add(primary);
	if (krona) names.add(krona);

	const phrases: string[] = [];
	for (const name of names) {
		phrases.push(`hey ${name}`, `hi ${name}`, `okay ${name}`, `ok ${name}`, name);
	}
	return phrases;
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

export type MicrophoneAccessResult =
	| { ok: true }
	| {
			ok: false;
			reason: 'denied' | 'unavailable' | 'not-found' | 'insecure';
			message: string;
	  };

/**
 * Request mic access. Prefer calling from a click/tap.
 * Uses unconstrained `{ audio: true }` — extra constraints can fail
 * even when the mic already works elsewhere in the app.
 */
export async function requestMicrophoneAccess(): Promise<MicrophoneAccessResult> {
	if (typeof window === 'undefined') {
		return {
			ok: false,
			reason: 'unavailable',
			message: 'Microphone is only available in the browser.',
		};
	}
	if (!window.isSecureContext) {
		return {
			ok: false,
			reason: 'insecure',
			message: 'Microphone needs HTTPS (or localhost).',
		};
	}
	if (!navigator.mediaDevices?.getUserMedia) {
		return {
			ok: false,
			reason: 'unavailable',
			message: 'This browser cannot access the microphone.',
		};
	}

	try {
		const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		stream.getTracks().forEach((track) => track.stop());
		return { ok: true };
	} catch (err) {
		const errName =
			err && typeof err === 'object' && 'name' in err
				? String((err as { name?: string }).name)
				: '';
		if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
			return {
				ok: false,
				reason: 'denied',
				message:
					'Microphone permission denied. Tap Allow when the browser asks, or set Microphone to Allow in the address-bar lock menu.',
			};
		}
		if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
			return {
				ok: false,
				reason: 'not-found',
				message: 'No microphone was found on this device.',
			};
		}
		return {
			ok: false,
			reason: 'unavailable',
			message: 'Could not access the microphone. Try again.',
		};
	}
}

/**
 * Warm up Web Speech from a user gesture so later background listening
 * is less likely to get `not-allowed`.
 */
export function primeSpeechRecognitionFromGesture(): boolean {
	const Ctor = getSpeechRecognitionCtor();
	if (!Ctor) return false;
	try {
		const recognition = new Ctor();
		recognition.continuous = false;
		recognition.interimResults = false;
		recognition.onerror = () => {
			try {
				recognition.abort();
			} catch {
				/* ignore */
			}
		};
		recognition.onend = () => {
			/* ignore */
		};
		recognition.start();
		window.setTimeout(() => {
			try {
				recognition.abort();
			} catch {
				/* ignore */
			}
		}, 400);
		return true;
	} catch {
		return false;
	}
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
