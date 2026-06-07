'use client';

import { readPomodoroPreferences } from '@/lib/pomodoroPreferences';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	try {
		if (!sharedAudioContext) {
			const Ctx =
				window.AudioContext ||
				(window as Window & { webkitAudioContext?: typeof AudioContext })
					.webkitAudioContext;
			if (!Ctx) return null;
			sharedAudioContext = new Ctx();
		}
		if (sharedAudioContext.state === 'suspended') {
			void sharedAudioContext.resume();
		}
		return sharedAudioContext;
	} catch {
		return null;
	}
}

/** Warm up audio after a user gesture so period-end bells are not blocked. */
export function primeTimerAlertAudio() {
	getAudioContext();
}

/** Short bell chime when a work or rest period completes. */
export function playTimerPeriodBell() {
	const { allowSound, notifyTimer } = readPomodoroPreferences();
	if (!allowSound || !notifyTimer) return;

	const ctx = getAudioContext();
	if (!ctx) return;

	const now = ctx.currentTime;
	const frequencies = [880, 1174.66, 1318.51];

	for (let i = 0; i < frequencies.length; i += 1) {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = 'sine';
		osc.frequency.setValueAtTime(frequencies[i], now + i * 0.04);
		gain.gain.setValueAtTime(0.0001, now + i * 0.04);
		gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.04 + 0.03);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 1.4);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now + i * 0.04);
		osc.stop(now + i * 0.04 + 1.45);
	}
}
