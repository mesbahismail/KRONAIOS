'use client';

import * as React from 'react';
import { usePomodoroTimer } from '@/components/PomodoroContext';

function modeShortLabel(mode: 'work' | 'break' | 'longBreak') {
	if (mode === 'work') return 'Work';
	if (mode === 'break') return 'Short rest';
	return 'Long rest';
}

/** Reflects active timer state in the browser tab title. */
export default function DocumentTitleTimer() {
	const { remaining, running, format, mode } = usePomodoroTimer();

	React.useEffect(() => {
		const base = 'Krona';
		// Only while the timer is running — not on landing/logged-out pages with
		// leftover or default remaining time from localStorage.
		if (running) {
			document.title = `${format(remaining)} · ${modeShortLabel(mode)} | ${base}`;
		} else {
			document.title = base;
		}
		return () => {
			document.title = base;
		};
	}, [remaining, running, format, mode]);

	return null;
}
