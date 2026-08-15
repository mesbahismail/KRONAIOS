/** Shared helpers for Krona AI voice / wake-word + spoken replies. */

export const DEFAULT_AI_ASSISTANT_NAME = 'Krona';

/** Fired on `window` when OpenAI TTS fails and we fall back (or can't). */
export const ASSISTANT_TTS_FAILED_EVENT = 'krona:assistant-tts-failed';

/** @deprecated Use ASSISTANT_TTS_FAILED_EVENT */
export const LAUREN_TTS_FAILED_EVENT = ASSISTANT_TTS_FAILED_EVENT;

/** Common mis-hearings of “Krona” from Web Speech. */
const KRONA_ALIASES = [
	'krona',
	'corona',
	'chrona',
	'crowna',
	'crona',
	'khrona',
	'kroona',
	'krohna',
	'krowna',
	'cronna',
	'krona ai',
	'corona ai',
];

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
			`yo ${name}`,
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
 * Also unlocks the `<audio>` element used for spoken replies.
 */
export async function primeVoiceFromGesture(): Promise<boolean> {
	const mic = await requestMicrophoneAccess();
	if (!mic.ok) return false;
	unlockAssistantAudio();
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
			onresult:
				| ((event: {
						resultIndex: number;
						results: ArrayLike<{
							isFinal: boolean;
							0?: { transcript: string };
						}>;
				  }) => void)
				| null;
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
				onresult:
					| ((event: {
							resultIndex: number;
							results: ArrayLike<{
								isFinal: boolean;
								0?: { transcript: string };
							}>;
					  }) => void)
					| null;
				onerror: ((event?: { error?: string }) => void) | null;
				onend: (() => void) | null;
		  })
		| null;
}

/* -------------------------------------------------------------------------- */
/* Assistant speech (spoken replies)                                          */
/* -------------------------------------------------------------------------- */

let assistantAudioEl: HTMLAudioElement | null = null;
let assistantAudioUnlocked = false;
/** Bumped every time we start/stop a reply so stale async work is ignored. */
let speechGeneration = 0;
let currentObjectUrl: string | null = null;

function getAssistantAudioEl(): HTMLAudioElement | null {
	if (typeof window === 'undefined' || typeof Audio === 'undefined') {
		return null;
	}
	if (!assistantAudioEl) {
		assistantAudioEl = new Audio();
		assistantAudioEl.preload = 'auto';
	}
	return assistantAudioEl;
}

function revokeCurrentObjectUrl(): void {
	if (currentObjectUrl) {
		try {
			URL.revokeObjectURL(currentObjectUrl);
		} catch {
			/* ignore */
		}
		currentObjectUrl = null;
	}
}

function stopBrowserTts(): void {
	if (typeof window === 'undefined') return;
	try {
		window.speechSynthesis?.cancel();
	} catch {
		/* ignore */
	}
}

export type StopAssistantSpeechOptions = {
	/**
	 * When true, waits a tick for the audio element to fully settle (pause +
	 * reset currentTime) before resolving — useful right before starting a
	 * fresh utterance so old `onended`/`onerror` handlers don't race the new one.
	 */
	settle?: boolean;
};

/** Stop any in-flight assistant audio or browser speech synthesis. */
export async function stopAssistantSpeech(
	options: StopAssistantSpeechOptions = {},
): Promise<void> {
	speechGeneration += 1;
	stopBrowserTts();

	const audio = getAssistantAudioEl();
	if (audio) {
		try {
			audio.onended = null;
			audio.onerror = null;
			audio.oncanplay = null;
			audio.oncanplaythrough = null;
			audio.pause();
			audio.removeAttribute('src');
			audio.load();
		} catch {
			/* ignore */
		}
	}
	revokeCurrentObjectUrl();

	if (options.settle) {
		await new Promise<void>((resolve) => {
			window.setTimeout(resolve, 30);
		});
	}
}

/**
 * Unlock the shared `<audio>` element (and browser speech synthesis) from a
 * user gesture, so later programmatic playback (e.g. after a wake word) is
 * allowed by autoplay policies.
 */
export function unlockAssistantAudio(): void {
	if (typeof window === 'undefined') return;
	if (assistantAudioUnlocked) return;
	assistantAudioUnlocked = true;

	const audio = getAssistantAudioEl();
	if (audio) {
		try {
			audio.muted = true;
			const playPromise = audio.play();
			if (playPromise && typeof playPromise.then === 'function') {
				playPromise
					.then(() => {
						audio.pause();
						audio.currentTime = 0;
						audio.muted = false;
					})
					.catch(() => {
						audio.muted = false;
					});
			} else {
				audio.pause();
				audio.muted = false;
			}
		} catch {
			assistantAudioUnlocked = false;
		}
	}

	try {
		if (window.speechSynthesis) {
			const warm = new SpeechSynthesisUtterance('');
			warm.volume = 0;
			window.speechSynthesis.speak(warm);
			window.speechSynthesis.cancel();
		}
	} catch {
		/* ignore */
	}
}

function speakWithBrowserTts(text: string, generation: number): Promise<void> {
	return new Promise((resolve) => {
		if (
			typeof window === 'undefined' ||
			!window.speechSynthesis ||
			typeof SpeechSynthesisUtterance === 'undefined'
		) {
			resolve();
			return;
		}
		try {
			window.speechSynthesis.cancel();
			const utterance = new SpeechSynthesisUtterance(text);
			utterance.rate = 1.12;
			utterance.pitch = 1;
			utterance.onend = () => resolve();
			utterance.onerror = () => resolve();
			if (generation !== speechGeneration) {
				resolve();
				return;
			}
			window.speechSynthesis.speak(utterance);
		} catch {
			resolve();
		}
	});
}

export type SpeakAssistantReplyOptions = {
	/** OpenAI TTS voice id (coral, onyx, nova, …). */
	voice?: string;
	/** @deprecated Prefer `voice`. */
	voiceId?: string;
	/** Talk mode — use agile, ChatGPT Advanced Voice–style TTS instructions. */
	voiceMode?: boolean;
	/** Called if OpenAI TTS fails and we fall back to (or skip) browser TTS. */
	onFallback?: (reason: string) => void;
};

/**
 * Speak a Krona AI reply out loud: fetches OpenAI ChatGPT-style speech from
 * `/api/ai/tts`, plays it, and falls back to the browser's built-in speech
 * synthesis (or silently gives up) on failure.
 *
 * Safe to call repeatedly — each call stops any previous utterance first and
 * uses a generation token so a late-resolving previous call can't clobber a
 * newer one.
 */
export async function speakAssistantReply(
	text: string,
	options: SpeakAssistantReplyOptions = {},
): Promise<void> {
	const trimmed = text.trim();
	if (!trimmed || typeof window === 'undefined') return;

	await stopAssistantSpeech({ settle: options.voiceMode ? false : true });
	const generation = speechGeneration;

	const emitFallback = (reason: string) => {
		options.onFallback?.(reason);
		try {
			window.dispatchEvent(
				new CustomEvent(ASSISTANT_TTS_FAILED_EVENT, { detail: { reason } }),
			);
		} catch {
			/* ignore */
		}
	};

	const voice = options.voice?.trim() || options.voiceId?.trim() || undefined;

	let res: Response;
	try {
		res = await fetch('/api/ai/tts', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				text: trimmed,
				voice,
				...(options.voiceMode ? { voiceMode: true } : {}),
			}),
		});
	} catch {
		if (generation !== speechGeneration) return;
		emitFallback('network');
		await speakWithBrowserTts(trimmed, generation);
		return;
	}

	if (generation !== speechGeneration) return;

	if (!res.ok) {
		emitFallback(`http-${res.status}`);
		await speakWithBrowserTts(trimmed, generation);
		return;
	}

	let blob: Blob;
	try {
		blob = await res.blob();
	} catch {
		if (generation !== speechGeneration) return;
		emitFallback('decode');
		await speakWithBrowserTts(trimmed, generation);
		return;
	}

	if (generation !== speechGeneration) return;

	const audio = getAssistantAudioEl();
	if (!audio) {
		emitFallback('no-audio-element');
		await speakWithBrowserTts(trimmed, generation);
		return;
	}

	const objectUrl = URL.createObjectURL(blob);

	await new Promise<void>((resolve) => {
		let settled = false;
		let playStarted = false;
		const finish = () => {
			if (settled) return;
			settled = true;
			audio.onended = null;
			audio.onerror = null;
			audio.oncanplay = null;
			audio.oncanplaythrough = null;
			resolve();
		};

		const timeoutId = window.setTimeout(() => {
			if (generation !== speechGeneration) {
				finish();
				return;
			}
			emitFallback('canplay-timeout');
			void speakWithBrowserTts(trimmed, generation).finally(finish);
		}, 4000);

		const tryPlay = () => {
			if (playStarted || settled) return;
			playStarted = true;
			window.clearTimeout(timeoutId);
			if (generation !== speechGeneration) {
				finish();
				return;
			}
			audio.oncanplay = null;
			audio.oncanplaythrough = null;
			audio.play().catch(() => {
				emitFallback('play-rejected');
				void speakWithBrowserTts(trimmed, generation).finally(finish);
			});
		};

		// Start as soon as the browser can play — don't wait for full buffer.
		audio.oncanplay = tryPlay;

		audio.onended = () => {
			window.clearTimeout(timeoutId);
			finish();
		};

		audio.onerror = () => {
			window.clearTimeout(timeoutId);
			if (generation !== speechGeneration) {
				finish();
				return;
			}
			emitFallback('audio-error');
			void speakWithBrowserTts(trimmed, generation).finally(finish);
		};

		revokeCurrentObjectUrl();
		currentObjectUrl = objectUrl;
		try {
			audio.src = objectUrl;
			audio.load();
			if (audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
				tryPlay();
			}
		} catch {
			window.clearTimeout(timeoutId);
			emitFallback('load-failed');
			void speakWithBrowserTts(trimmed, generation).finally(finish);
		}
	});
}
