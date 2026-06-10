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
		if (running || remaining > 0) {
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
