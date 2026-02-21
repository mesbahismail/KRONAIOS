'use client';

import * as React from 'react';

type TimerMode = 'work' | 'break' | 'longBreak';

type Session = {
	timestamp: string;
	duration: number;
	mode: TimerMode;
};

type DayTotals = {
	date: string;
	work: number;
	rest: number;
};

type PomodoroContextValue = {
	mode: TimerMode;
	setMode: (mode: TimerMode) => void;
	remaining: number;
	running: boolean;
	start: () => void;
	pause: () => void;
	skip: () => void;
	reset: () => void;
	format: (seconds: number) => string;
	todayTotal: { work: number; rest: number };
	last7Days: DayTotals[];
	formatHours: (seconds: number) => string;
	resetTimerForMode: (mode: TimerMode) => void;
	sessions: Session[];
};

const DURATIONS: Record<TimerMode, number> = {
	work: 25 * 60,
	break: 5 * 60,
	longBreak: 15 * 60,
};

const PomodoroContext = React.createContext<PomodoroContextValue | null>(null);

function toDayKey(date: Date) {
	return date.toISOString().slice(0, 10);
}

export function PomodoroProvider({ children }: { children: React.ReactNode }) {
	const [mode, setModeState] = React.useState<TimerMode>('work');
	const [remaining, setRemaining] = React.useState<number>(DURATIONS.work);
	const [running, setRunning] = React.useState(false);
	const [sessions, setSessions] = React.useState<Session[]>([]);

	React.useEffect(() => {
		try {
			const raw = localStorage.getItem('krona:pomodoro:sessions');
			if (!raw) return;
			const parsed = JSON.parse(raw) as Session[];
			if (Array.isArray(parsed)) setSessions(parsed);
		} catch {
			// no-op
		}
	}, []);

	React.useEffect(() => {
		localStorage.setItem('krona:pomodoro:sessions', JSON.stringify(sessions));
	}, [sessions]);

	const resetTimerForMode = React.useCallback((nextMode: TimerMode) => {
		setRemaining(DURATIONS[nextMode]);
	}, []);

	const setMode = React.useCallback(
		(nextMode: TimerMode) => {
			setModeState(nextMode);
			setRunning(false);
			resetTimerForMode(nextMode);
		},
		[resetTimerForMode],
	);

	React.useEffect(() => {
		if (!running) return;

		const interval = window.setInterval(() => {
			setRemaining((prev) => {
				if (prev > 1) return prev - 1;
				return 0;
			});
		}, 1000);

		return () => window.clearInterval(interval);
	}, [running]);

	React.useEffect(() => {
		if (remaining !== 0 || !running) return;

		const completedMode = mode;
		setRunning(false);
		setSessions((prev) => [
			...prev,
			{
				timestamp: new Date().toISOString(),
				duration: DURATIONS[completedMode],
				mode: completedMode,
			},
		]);

		const nextMode: TimerMode = completedMode === 'work' ? 'break' : 'work';
		setModeState(nextMode);
		setRemaining(DURATIONS[nextMode]);
	}, [mode, remaining, running]);

	const start = React.useCallback(() => setRunning(true), []);
	const pause = React.useCallback(() => setRunning(false), []);
	const reset = React.useCallback(() => {
		setRunning(false);
		setRemaining(DURATIONS[mode]);
	}, [mode]);
	const skip = React.useCallback(() => {
		setRunning(false);
		const nextMode: TimerMode = mode === 'work' ? 'break' : 'work';
		setModeState(nextMode);
		setRemaining(DURATIONS[nextMode]);
	}, [mode]);

	const format = React.useCallback((seconds: number) => {
		const safe = Math.max(0, Math.floor(seconds));
		const mm = String(Math.floor(safe / 60)).padStart(2, '0');
		const ss = String(safe % 60).padStart(2, '0');
		return `${mm}:${ss}`;
	}, []);

	const formatHours = React.useCallback((seconds: number) => {
		const safe = Math.max(0, Number(seconds) || 0);
		const hours = safe / 3600;
		return `${hours.toFixed(1)}h`;
	}, []);

	const { todayTotal, last7Days } = React.useMemo(() => {
		const now = new Date();
		const todayKey = toDayKey(now);
		const seed = new Map<string, { work: number; rest: number }>();

		for (let i = 0; i < 7; i += 1) {
			const d = new Date(now);
			d.setDate(d.getDate() - i);
			seed.set(toDayKey(d), { work: 0, rest: 0 });
		}

		sessions.forEach((s) => {
			const key = toDayKey(new Date(s.timestamp));
			if (!seed.has(key)) return;
			const bucket = seed.get(key)!;
			if (s.mode === 'work') bucket.work += s.duration;
			else bucket.rest += s.duration;
		});

		const today = seed.get(todayKey) ?? { work: 0, rest: 0 };
		const lastDays: DayTotals[] = Array.from(seed.entries())
			.map(([date, totals]) => ({ date, ...totals }))
			.sort((a, b) => a.date.localeCompare(b.date));

		return { todayTotal: today, last7Days: lastDays };
	}, [sessions]);

	const value = React.useMemo<PomodoroContextValue>(
		() => ({
			mode,
			setMode,
			remaining,
			running,
			start,
			pause,
			skip,
			reset,
			format,
			todayTotal,
			last7Days,
			formatHours,
			resetTimerForMode,
			sessions,
		}),
		[
			mode,
			setMode,
			remaining,
			running,
			start,
			pause,
			skip,
			reset,
			format,
			todayTotal,
			last7Days,
			formatHours,
			resetTimerForMode,
			sessions,
		],
	);

	return (
		<PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>
	);
}

export function usePomodoro() {
	const ctx = React.useContext(PomodoroContext);
	if (!ctx) {
		throw new Error('usePomodoro must be used within PomodoroProvider');
	}
	return ctx;
}
