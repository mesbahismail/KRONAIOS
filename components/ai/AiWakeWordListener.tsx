'use client';

import * as React from 'react';
import { useAiChat } from '@/components/ai/AiChatProvider';
import {
	getSpeechRecognitionCtor,
	matchWakeCommand,
	resolveAssistantName,
} from '@/lib/ai/voiceWake';
import { canUseAiVoiceCommands } from '@/lib/ai/voiceCommandAccess';
import { showKronaToast } from '@/lib/kronaToast';
import { loadUserAppSettings } from '@/lib/userAppSettings';
import { supabase } from '@/lib/supabaseClient';

type RecognitionLike = {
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
};

/**
 * Background wake-word listener while the Krona browser tab is visible.
 * Voice commands ON → mic listens → “Hey Krona” opens AI from any page.
 */
export default function AiWakeWordListener() {
	const {
		hasAccess,
		commandListening,
		queueWakeActivation,
		assistantName,
		setAssistantName,
		refreshAccess,
	} = useAiChat();

	const [handsFreeOn, setHandsFreeOn] = React.useState(false);
	const [voiceAccessAllowed, setVoiceAccessAllowed] = React.useState(false);
	const [settingsReady, setSettingsReady] = React.useState(false);
	const [tabVisible, setTabVisible] = React.useState(true);
	const [listeningActive, setListeningActive] = React.useState(false);

	const recognitionRef = React.useRef<RecognitionLike | null>(null);
	const restartTimerRef = React.useRef<number | null>(null);
	const sessionRef = React.useRef(0);
	const stoppingRef = React.useRef(false);
	const firedRef = React.useRef(false);
	const assistantNameRef = React.useRef(assistantName);
	const shouldListenRef = React.useRef(false);
	const cooldownUntilRef = React.useRef(0);

	assistantNameRef.current = assistantName;

	const loadSettings = React.useCallback(async () => {
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				setHandsFreeOn(false);
				setVoiceAccessAllowed(false);
				setSettingsReady(true);
				return;
			}
			setVoiceAccessAllowed(canUseAiVoiceCommands(user.email));
			const settings = await loadUserAppSettings(user.id);
			const ai = settings.ai ?? {};
			setAssistantName(resolveAssistantName(ai.assistantName));
			setHandsFreeOn(ai.voiceEnabled !== false && Boolean(ai.wakeWordEnabled));
		} catch {
			/* ignore */
		} finally {
			setSettingsReady(true);
		}
	}, [setAssistantName]);

	React.useEffect(() => {
		void loadSettings();
		void refreshAccess();
		const onUpdate = () => {
			void loadSettings();
			void refreshAccess();
		};
		window.addEventListener('krona:ai-settings-updated', onUpdate);
		return () =>
			window.removeEventListener('krona:ai-settings-updated', onUpdate);
	}, [loadSettings, refreshAccess]);

	React.useEffect(() => {
		const sync = () => setTabVisible(document.visibilityState === 'visible');
		sync();
		document.addEventListener('visibilitychange', sync);
		return () => document.removeEventListener('visibilitychange', sync);
	}, []);

	const shouldListen =
		settingsReady &&
		hasAccess === true &&
		voiceAccessAllowed &&
		handsFreeOn &&
		tabVisible &&
		!commandListening;

	shouldListenRef.current = shouldListen;

	React.useEffect(() => {
		if (!shouldListen) {
			stoppingRef.current = true;
			sessionRef.current += 1;
			if (restartTimerRef.current) {
				window.clearTimeout(restartTimerRef.current);
				restartTimerRef.current = null;
			}
			const rec = recognitionRef.current;
			recognitionRef.current = null;
			try {
				rec?.abort();
			} catch {
				/* ignore */
			}
			setListeningActive(false);
			return;
		}

		const Ctor = getSpeechRecognitionCtor();
		if (!Ctor) {
			showKronaToast('Voice wake needs Chrome or Edge (speech recognition).', {
				duration: 5000,
			});
			return;
		}

		let cancelled = false;
		stoppingRef.current = false;
		firedRef.current = false;

		const clearRestart = () => {
			if (restartTimerRef.current) {
				window.clearTimeout(restartTimerRef.current);
				restartTimerRef.current = null;
			}
		};

		const scheduleStart = (delayMs: number) => {
			if (cancelled || !shouldListenRef.current) return;
			clearRestart();
			restartTimerRef.current = window.setTimeout(() => {
				restartTimerRef.current = null;
				startSession();
			}, delayMs);
		};

		const startSession = () => {
			if (cancelled || !shouldListenRef.current) return;
			if (Date.now() < cooldownUntilRef.current) {
				scheduleStart(cooldownUntilRef.current - Date.now());
				return;
			}
			if (document.visibilityState === 'hidden') return;

			const session = ++sessionRef.current;
			stoppingRef.current = true;
			const prev = recognitionRef.current;
			recognitionRef.current = null;
			try {
				prev?.abort();
			} catch {
				/* ignore */
			}
			stoppingRef.current = false;
			firedRef.current = false;

			const recognition = new Ctor() as RecognitionLike;
			recognition.continuous = true;
			recognition.interimResults = true;
			recognition.lang = navigator.language || 'en-US';

			recognition.onresult = (event) => {
				if (session !== sessionRef.current) return;
				if (firedRef.current || !shouldListenRef.current) return;

				let interim = '';
				let finalText = '';
				for (let i = event.resultIndex; i < event.results.length; i += 1) {
					const result = event.results[i];
					const text = result?.[0]?.transcript?.trim() ?? '';
					if (!text) continue;
					if (result.isFinal) finalText = `${finalText} ${text}`.trim();
					else interim = text;
				}

				const candidate = (finalText || interim).trim();
				if (!candidate) return;

				const match = matchWakeCommand(candidate, assistantNameRef.current);
				if (!match.matched) return;

				// Prefer finals; allow interim only for clean wake-only phrases.
				if (!finalText) {
					const onlyWake = match.command === '';
					if (!onlyWake) return;
				}

				firedRef.current = true;
				cooldownUntilRef.current = Date.now() + 3000;

				const name = resolveAssistantName(assistantNameRef.current);
				showKronaToast(
					match.command
						? `${name} got it — opening AI…`
						: `Heard “Hey ${name}” — listening…`,
					{ duration: 2800 },
				);

				stoppingRef.current = true;
				recognitionRef.current = null;
				try {
					recognition.abort();
				} catch {
					/* ignore */
				}

				queueWakeActivation(match.command);
				scheduleStart(3000);
			};

			recognition.onerror = (event) => {
				if (session !== sessionRef.current) return;
				recognitionRef.current = null;
				setListeningActive(false);
				if (cancelled || !shouldListenRef.current) return;
				const code = event?.error ?? '';
				if (code === 'aborted' || stoppingRef.current) return;
				if (code === 'not-allowed' || code === 'service-not-allowed') {
					scheduleStart(5000);
					return;
				}
				scheduleStart(code === 'no-speech' ? 500 : 900);
			};

			recognition.onend = () => {
				if (session !== sessionRef.current) return;
				recognitionRef.current = null;
				setListeningActive(false);
				if (cancelled || !shouldListenRef.current) return;
				if (stoppingRef.current || firedRef.current) return;
				scheduleStart(400);
			};

			recognitionRef.current = recognition;
			try {
				recognition.start();
				setListeningActive(true);
			} catch {
				setListeningActive(false);
				scheduleStart(800);
			}
		};

		startSession();

		return () => {
			cancelled = true;
			stoppingRef.current = true;
			sessionRef.current += 1;
			clearRestart();
			const rec = recognitionRef.current;
			recognitionRef.current = null;
			try {
				rec?.abort();
			} catch {
				/* ignore */
			}
			setListeningActive(false);
		};
	}, [shouldListen, queueWakeActivation]);

	// Tiny status pill so users can see wake listening is actually on.
	if (!voiceAccessAllowed || !handsFreeOn || hasAccess !== true) return null;

	return (
		<div
			aria-live="polite"
			style={{
				position: 'fixed',
				left: 16,
				bottom: 16,
				zIndex: 1200,
				pointerEvents: 'none',
				display: tabVisible ? 'flex' : 'none',
				alignItems: 'center',
				gap: 8,
				padding: '8px 12px',
				borderRadius: 999,
				background: 'var(--krona-dropdown-bg)',
				border: '1px solid var(--krona-surface-border)',
				backdropFilter: 'blur(16px)',
				color: 'var(--krona-text, #fff)',
				fontFamily: 'Poppins, sans-serif',
				fontSize: 12,
				fontWeight: 600,
				opacity: listeningActive ? 1 : 0.55,
			}}
		>
			<span
				style={{
					width: 8,
					height: 8,
					borderRadius: 999,
					background: listeningActive ? '#4ade80' : 'var(--krona-text-36)',
					boxShadow: listeningActive ? '0 0 8px rgba(74,222,128,0.7)' : 'none',
				}}
			/>
			{listeningActive
				? `Listening for Hey ${resolveAssistantName(assistantName)}`
				: 'Voice standby…'}
		</div>
	);
}
