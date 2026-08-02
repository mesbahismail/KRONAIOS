/** Shared helpers for Krona AI voice / wake-word. */

export const DEFAULT_AI_ASSISTANT_NAME = 'Krona';

/** Common mis-hearings of “Krona” from Web Speech. */
const KRONA_ALIASES = ['krona', 'corona', 'chrona', 'crowna', 'crona', 'khrona'];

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

/** Wake phrases derived from the assistant name + Krona aliases. */
export function buildWakePhrases(assistantName: string): string[] {
	const names = new Set<string>(KRONA_ALIASES);
	const primary = normalizeSpeechText(assistantName);
	if (primary) names.add(primary);

	const phrases: string[] = [];
	for (const name of names) {
		phrases.push(
			`hey ${name}`,
			`hi ${name}`,
			`okay ${name}`,
			`ok ${name}`,
			`hello ${name}`,
		);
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
		// “hey krona…” with no trailing space yet in interim results
		if (normalized.startsWith(phrase)) {
			const rest = normalized.slice(phrase.length).trim();
			return { matched: true, command: rest };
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
 * Warm up mic + speech from a click so background listening can start.
 */
export async function primeVoiceFromGesture(): Promise<boolean> {
	const mic = await requestMicrophoneAccess();
	if (!mic.ok) return false;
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
		recognition.start();
		window.setTimeout(() => {
			try {
				recognition.abort();
			} catch {
				/* ignore */
			}
		}, 250);
		return true;
	} catch {
		return true; // mic worked; speech prime is best-effort
	}
}

/** @deprecated use primeVoiceFromGesture */
export function primeSpeechRecognitionFromGesture(): boolean {
	void primeVoiceFromGesture();
	return Boolean(getSpeechRecognitionCtor());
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
