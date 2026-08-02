'use client';

import * as React from 'react';
import { useAiChat } from '@/components/ai/AiChatProvider';
import {
	getSpeechRecognitionCtor,
	matchWakeCommand,
	resolveAssistantName,
} from '@/lib/ai/voiceWake';
import { showKronaToast } from '@/lib/kronaToast';
import { loadUserAppSettings } from '@/lib/userAppSettings';
import { supabase } from '@/lib/supabaseClient';

/**
 * Background wake-word listener while the Krona browser tab is visible.
 * Requires Voice commands ON. Saying “Hey Krona” (or Hey {AI name}) from any
 * page opens the AI panel and records / runs the spoken command.
 */
export default function AiWakeWordListener() {
	const {
		hasAccess,
		commandListening,
		queueWakeActivation,
		assistantName,
		setAssistantName,
	} = useAiChat();

	const [voiceEnabled, setVoiceEnabled] = React.useState(false);
	const [settingsReady, setSettingsReady] = React.useState(false);
	const [tabVisible, setTabVisible] = React.useState(
		() => typeof document !== 'undefined' && document.visibilityState === 'visible',
	);

	const recognitionRef = React.useRef<{
		stop: () => void;
		abort: () => void;
		start: () => void;
	} | null>(null);
	const restartTimerRef = React.useRef<number | null>(null);
	const pausedRef = React.useRef(false);
	const assistantNameRef = React.useRef(assistantName);
	const cooldownUntilRef = React.useRef(0);
	const shouldListenRef = React.useRef(false);

	assistantNameRef.current = assistantName;

	const loadSettings = React.useCallback(async () => {
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				setVoiceEnabled(false);
				setSettingsReady(true);
				return;
			}
			const settings = await loadUserAppSettings(user.id);
			const ai = settings.ai ?? {};
			const name = resolveAssistantName(ai.assistantName);
			setAssistantName(name);
			// Hands-free listening requires Voice commands enabled in settings.
			setVoiceEnabled(ai.voiceEnabled !== false && Boolean(ai.wakeWordEnabled));
		} catch {
			/* ignore */
		} finally {
			setSettingsReady(true);
		}
	}, [setAssistantName]);

	React.useEffect(() => {
		void loadSettings();
		const onUpdate = () => void loadSettings();
		window.addEventListener('krona:ai-settings-updated', onUpdate);
		return () =>
			window.removeEventListener('krona:ai-settings-updated', onUpdate);
	}, [loadSettings]);

	React.useEffect(() => {
		const sync = () => {
			setTabVisible(document.visibilityState === 'visible');
		};
		sync();
		document.addEventListener('visibilitychange', sync);
		return () => document.removeEventListener('visibilitychange', sync);
	}, []);

	const stopWake = React.useCallback((opts?: { abort?: boolean }) => {
		if (restartTimerRef.current) {
			window.clearTimeout(restartTimerRef.current);
			restartTimerRef.current = null;
		}
		const recognition = recognitionRef.current;
		recognitionRef.current = null;
		try {
			if (opts?.abort) recognition?.abort();
			else recognition?.stop();
		} catch {
			/* ignore */
		}
	}, []);

	const shouldListen =
		settingsReady &&
		hasAccess === true &&
		voiceEnabled &&
		tabVisible &&
		!commandListening;

	shouldListenRef.current = shouldListen;

	React.useEffect(() => {
		pausedRef.current = !shouldListen;
		if (!shouldListen) {
			stopWake({ abort: true });
			return;
		}

		const Ctor = getSpeechRecognitionCtor();
		if (!Ctor) return;

		let cancelled = false;

		const scheduleStart = (delayMs: number) => {
			if (restartTimerRef.current) {
				window.clearTimeout(restartTimerRef.current);
			}
			restartTimerRef.current = window.setTimeout(() => {
				restartTimerRef.current = null;
				start();
			}, delayMs);
		};

		const start = () => {
			if (cancelled || !shouldListenRef.current) return;
			if (pausedRef.current && Date.now() < cooldownUntilRef.current) {
				scheduleStart(Math.max(200, cooldownUntilRef.current - Date.now()));
				return;
			}
			pausedRef.current = false;
			if (document.visibilityState === 'hidden') return;

			stopWake({ abort: true });
			const recognition = new Ctor();
			recognition.continuous = true;
			recognition.interimResults = true;
			recognition.lang =
				typeof navigator !== 'undefined' && navigator.language
					? navigator.language
					: 'en-US';

			recognition.onresult = (event) => {
				if (pausedRef.current || !shouldListenRef.current) return;
				let finalText = '';
				for (let i = event.resultIndex; i < event.results.length; i += 1) {
					const result = event.results[i];
					if (!result?.isFinal) continue;
					const chunk = result[0]?.transcript?.trim() ?? '';
					if (chunk) finalText = `${finalText} ${chunk}`.trim();
				}
				if (!finalText) return;

				const match = matchWakeCommand(finalText, assistantNameRef.current);
				if (!match.matched) return;

				pausedRef.current = true;
				cooldownUntilRef.current = Date.now() + 2500;
				stopWake({ abort: true });

				const name = resolveAssistantName(assistantNameRef.current);
				if (match.command) {
					showKronaToast(`${name} got your command…`, { duration: 2500 });
				} else {
					showKronaToast(`Listening…`, { duration: 3000 });
				}
				// Opens AI from any page (projects, etc.) then records / runs command.
				queueWakeActivation(match.command);
				scheduleStart(2500);
			};

			recognition.onerror = (event) => {
				const code = event?.error ?? '';
				recognitionRef.current = null;
				if (cancelled || !shouldListenRef.current) return;
				if (code === 'not-allowed' || code === 'service-not-allowed') {
					scheduleStart(4000);
					return;
				}
				if (code === 'aborted') return;
				scheduleStart(code === 'no-speech' ? 400 : 800);
			};

			recognition.onend = () => {
				recognitionRef.current = null;
				if (cancelled || !shouldListenRef.current) return;
				if (pausedRef.current && Date.now() < cooldownUntilRef.current) {
					scheduleStart(Math.max(200, cooldownUntilRef.current - Date.now()));
					return;
				}
				scheduleStart(280);
			};

			recognitionRef.current = recognition;
			try {
				recognition.start();
			} catch {
				scheduleStart(600);
			}
		};

		start();

		return () => {
			cancelled = true;
			stopWake({ abort: true });
		};
	}, [shouldListen, queueWakeActivation, stopWake]);

	return null;
}
