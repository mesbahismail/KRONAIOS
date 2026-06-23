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

/** Celebratory tone when all daily challenge goals are completed. */
export function playChallengeCompleteSound() {
	const { allowSound } = readPomodoroPreferences();
	if (!allowSound) return;

	const ctx = getAudioContext();
	if (!ctx) return;

	const now = ctx.currentTime;
	const notes = [523.25, 659.25, 783.99, 1046.5];

	for (let i = 0; i < notes.length; i += 1) {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = 'triangle';
		osc.frequency.setValueAtTime(notes[i], now + i * 0.12);
		gain.gain.setValueAtTime(0.0001, now + i * 0.12);
		gain.gain.exponentialRampToValueAtTime(0.28, now + i * 0.12 + 0.04);
		gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.85);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(now + i * 0.12);
		osc.stop(now + i * 0.12 + 0.9);
	}
}
