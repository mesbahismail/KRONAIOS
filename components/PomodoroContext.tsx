'use client';

import React, {
	createContext,
	useContext,
	useEffect,
	useState,
	useRef,
} from 'react';
import { supabase } from '@/lib/supabaseClient';
import { logEventSync } from '@/lib/telemetry';
export function usePomodoro() {
	const context = useContext(PomodoroContext);
	if (!context) {
		throw new Error('usePomodoro must be used within a PomodoroProvider');
	}
	return context;
}

export interface PomodoroState {
	mode: 'work' | 'break' | 'longBreak';
	setMode: (mode: 'work' | 'break' | 'longBreak') => void;
	remaining: number;
	running: boolean;
	start: () => void;
	pause: () => void;
	skip: () => void;
	reset: () => void;
	format: (seconds: number) => string;
	todayTotal: { work: number; rest: number };
	last7Days: Array<{ date: Date; work: number; rest: number; key: string }>;
	formatHours: (seconds: number) => string;
	sessions: Array<{ timestamp: number; duration: number }>;
	resetTimerForMode: (mode: 'work' | 'break' | 'longBreak') => void;
	durations: {
		workMinutes: number;
		breakMinutes: number;
		longBreakMinutes: number;
	};
	setDurations: (next: {
		workMinutes: number;
		breakMinutes: number;
		longBreakMinutes: number;
	}) => void;
}

const DEFAULT_WORK_SECONDS = 25 * 60;
const DEFAULT_BREAK_SECONDS = 5 * 60;
const DEFAULT_LONG_BREAK_SECONDS = 15 * 60;
const SESSIONS_KEY = 'pomodoro_sessions'; // work sessions only
const REST_SESSIONS_KEY = 'pomodoro_rest_sessions';
const POMODORO_CONFIG_KEY = 'krona:pomodoro-config';

type PomodoroDurationsSeconds = {
	work: number;
	break: number;
	longBreak: number;
};

export const PomodoroContext = createContext<PomodoroState | null>(null);

export const PomodoroProvider = ({
	children,
}: {
	children: React.ReactNode;
}) => {
	const [durationsSeconds, setDurationsSeconds] =
		useState<PomodoroDurationsSeconds>(() => {
			if (typeof window === 'undefined') {
				return {
					work: DEFAULT_WORK_SECONDS,
					break: DEFAULT_BREAK_SECONDS,
					longBreak: DEFAULT_LONG_BREAK_SECONDS,
				};
			}
			try {
				const raw = window.localStorage.getItem(POMODORO_CONFIG_KEY);
				if (!raw) {
					return {
						work: DEFAULT_WORK_SECONDS,
						break: DEFAULT_BREAK_SECONDS,
						longBreak: DEFAULT_LONG_BREAK_SECONDS,
					};
				}
				const parsed = JSON.parse(raw) as Partial<PomodoroDurationsSeconds>;
				return {
					work:
						Number.isFinite(parsed.work) && Number(parsed.work) >= 60
							? Number(parsed.work)
							: DEFAULT_WORK_SECONDS,
					break:
						Number.isFinite(parsed.break) && Number(parsed.break) >= 60
							? Number(parsed.break)
							: DEFAULT_BREAK_SECONDS,
					longBreak:
						Number.isFinite(parsed.longBreak) && Number(parsed.longBreak) >= 60
							? Number(parsed.longBreak)
							: DEFAULT_LONG_BREAK_SECONDS,
				};
			} catch {
				return {
					work: DEFAULT_WORK_SECONDS,
					break: DEFAULT_BREAK_SECONDS,
					longBreak: DEFAULT_LONG_BREAK_SECONDS,
				};
			}
		});

	const [mode, setModeState] = useState<'work' | 'break' | 'longBreak'>('work');
	const [remaining, setRemaining] = useState<number>(durationsSeconds.work);
	const [running, setRunning] = useState<boolean>(false);
	const [todayKey, setTodayKey] = useState<string>('1970-01-01');

	const [workCycleCount, setWorkCycleCount] = useState<number>(0);

	// Sessions persisted in localStorage
	const [sessions, setSessions] = useState<
		Array<{ timestamp: number; duration: number }>
	>([]);

	// Rest sessions persisted in localStorage
	const [restSessions, setRestSessions] = useState<
		Array<{ timestamp: number; duration: number }>
	>([]);

	// keep ref to running state to use inside interval callback without stale closures
	const runningRef = useRef(running);
	runningRef.current = running;

	const modeRef = useRef(mode);
	modeRef.current = mode;

	const durationsRef = useRef(durationsSeconds);
	durationsRef.current = durationsSeconds;

	// Track active work segment start time to flush partials on pause/skip/reset
	const activeStartAtRef = useRef<number | null>(null);

	const getSelectedTaskId = () => {
		try {
			return typeof window !== 'undefined'
				? window.localStorage.getItem('krona:selectedTaskId')
				: null;
		} catch {
			return null;
		}
	};

	const flushActiveWork = (overrideSeconds?: number) => {
		if (modeRef.current !== 'work') return;
		const now = Date.now();
		let duration = 0;
		if (typeof overrideSeconds === 'number') {
			duration = overrideSeconds;
		} else if (activeStartAtRef.current) {
			duration = Math.max(
				0,
				Math.floor((now - activeStartAtRef.current) / 1000),
			);
		}
		if (duration > 0) {
			const taskId = getSelectedTaskId();
			logEventSync('task_time_add', {
				task_id: taskId,
				duration_seconds: duration,
				at: new Date().toISOString(),
			});
			// Best-effort: increment task total time in Supabase
			(async () => {
				try {
					if (!taskId) return;
					const {
						data: { user },
					} = await supabase.auth.getUser();
					if (!user) return;
					const { data: t } = await supabase
						.from('tasks')
						.select('id,total_time_seconds')
						.eq('id', taskId)
						.eq('user_id', user.id)
						.maybeSingle();
					if (!t) return;
					const current = Number(t.total_time_seconds || 0);
					await supabase
						.from('tasks')
						.update({ total_time_seconds: current + duration })
						.eq('id', taskId)
						.eq('user_id', user.id);
				} catch {}
			})();
		}
		activeStartAtRef.current = null;
	};

	// Persist sessions when changed
	useEffect(() => {
		if (typeof window === 'undefined') return;
		const raw = localStorage.getItem(SESSIONS_KEY);
		if (raw) {
			try {
				setSessions(JSON.parse(raw));
			} catch {
				setSessions([]);
			}
		}
		const rawRest = localStorage.getItem(REST_SESSIONS_KEY);
		if (rawRest) {
			try {
				setRestSessions(JSON.parse(rawRest));
			} catch {
				setRestSessions([]);
			}
		}
	}, []);

	useEffect(() => {
		const now = new Date();
		now.setHours(0, 0, 0, 0);
		setTodayKey(now.toISOString().slice(0, 10));
	}, []);

	// Persist sessions when changed
	useEffect(() => {
		if (typeof window !== 'undefined') {
			localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
		}
	}, [sessions]);

	// Persist rest sessions when changed
	useEffect(() => {
		if (typeof window !== 'undefined') {
			localStorage.setItem(REST_SESSIONS_KEY, JSON.stringify(restSessions));
		}
	}, [restSessions]);

	// Persist timer configuration when changed
	useEffect(() => {
		if (typeof window === 'undefined') return;
		localStorage.setItem(POMODORO_CONFIG_KEY, JSON.stringify(durationsSeconds));
	}, [durationsSeconds]);

	// utility to get seconds for a mode
	const secondsForMode = (
		m: 'work' | 'break' | 'longBreak',
		values: PomodoroDurationsSeconds = durationsRef.current,
	) =>
		m === 'work' ? values.work : m === 'break' ? values.break : values.longBreak;

	const setDurations = (next: {
		workMinutes: number;
		breakMinutes: number;
		longBreakMinutes: number;
	}) => {
		const work = Math.max(60, Math.round(Number(next.workMinutes || 0) * 60));
		const shortBreak = Math.max(
			60,
			Math.round(Number(next.breakMinutes || 0) * 60),
		);
		const longBreak = Math.max(
			60,
			Math.round(Number(next.longBreakMinutes || 0) * 60),
		);
		const updated = { work, break: shortBreak, longBreak };
		setDurationsSeconds(updated);
		const nextRemaining = secondsForMode(modeRef.current, updated);
		setRemaining((current) =>
			runningRef.current ? Math.min(current, nextRemaining) : nextRemaining,
		);
	};

	// Sync state with localStorage
	useEffect(() => {
		localStorage.setItem(
			'pomodoro_state',
			JSON.stringify({ remaining, mode, running }),
		);
	}, [remaining, mode, running]);

	useEffect(() => {
		const saved = localStorage.getItem('pomodoro_state');
		if (saved) {
			const { remaining: r, mode: m, running } = JSON.parse(saved);
			const restoredMode: 'work' | 'break' | 'longBreak' =
				m === 'break' || m === 'longBreak' ? m : 'work';
			const restoredRemaining = Number(r);
			const clampedRemaining =
				isFinite(restoredRemaining) && restoredRemaining > 0
					? Math.min(secondsForMode(restoredMode), restoredRemaining)
					: secondsForMode(restoredMode);
			setModeState(restoredMode);
			setRemaining(clampedRemaining);
			setRunning(false); // start paused to avoid instant completion loops
		}
	}, []);

	// Interval ticking (stable while running)
	useEffect(() => {
		if (!running) return;
		const interval = setInterval(() => {
			setRemaining((r) => Math.max(0, r - 1));
		}, 1000);
		return () => clearInterval(interval);
	}, [running]);

	// React to remaining hitting 0
	useEffect(() => {
		if (remaining > 0) return;

		const currentDurations = durationsRef.current;
		// Only trigger transition when timer just ended
		if (modeRef.current === 'work') {
			// flush current work segment in addition to session insert
			flushActiveWork(currentDurations.work);
			// record work session
			const finishedDuration = currentDurations.work;
			const newSession = { timestamp: Date.now(), duration: finishedDuration };
			setSessions((s) => [newSession, ...s].slice(0, 500)); // keep limit
			logEventSync('session_completed', {
				kind: 'work',
				duration_seconds: finishedDuration,
			});
			logEventSync('session_completed', {
				kind: 'work',
				duration_seconds: finishedDuration,
			});

			// Persist to Supabase (client-side with RLS)
			(async () => {
				try {
					const {
						data: { user },
					} = await supabase.auth.getUser();
					if (!user) return;
					const startedAt = new Date(
						Date.now() - finishedDuration * 1000,
					).toISOString();
					// Try to attach selected task from localStorage if available
					const selectedTaskId =
						typeof window !== 'undefined'
							? window.localStorage.getItem('krona:selectedTaskId')
							: null;
					await supabase.from('sessions').insert([
						{
							user_id: user.id,
							started_at: startedAt,
							duration_seconds: finishedDuration,
							session_kind: 'work',
							task_id: selectedTaskId || null,
						},
					]);
				} catch {}
			})();

			// increment work cycle
			setWorkCycleCount((c) => c + 1);

			// pick break type
			const nextMode = (workCycleCount + 1) % 4 === 0 ? 'longBreak' : 'break';
			setMode(nextMode);
			setRemaining(secondsForMode(nextMode, currentDurations));

			// stop or auto-start depending on UX; here we'll auto-start breaks
			setRunning(true);
			return;
		}

		// For break or longBreak, auto-switch back to work
		if (modeRef.current === 'break' || modeRef.current === 'longBreak') {
			// record rest session
			const finishedDuration =
				modeRef.current === 'longBreak'
					? currentDurations.longBreak
					: currentDurations.break;
			const newRest = { timestamp: Date.now(), duration: finishedDuration };
			setRestSessions((s) => [newRest, ...s].slice(0, 500));
			logEventSync('session_completed', {
				kind: 'rest',
				duration_seconds: finishedDuration,
			});
			logEventSync('session_completed', {
				kind: 'rest',
				duration_seconds: finishedDuration,
			});

			// Persist to Supabase (client-side with RLS)
			(async () => {
				try {
					const {
						data: { user },
					} = await supabase.auth.getUser();
					if (!user) return;
					const startedAt = new Date(
						Date.now() - finishedDuration * 1000,
					).toISOString();
					await supabase.from('sessions').insert([
						{
							user_id: user.id,
							started_at: startedAt,
							duration_seconds: finishedDuration,
							session_kind: 'rest',
							task_id: null,
						},
					]);
				} catch {}
			})();
			setMode('work');
			setRemaining(currentDurations.work);
			setRunning(false); // or true if you want to auto-start work
		}
	}, [remaining]);

	// Format seconds as mm:ss
	const format = (seconds: number): string => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins.toString().padStart(2, '0')}:${secs
			.toString()
			.padStart(2, '0')}`;
	};

	const formatHours = (seconds: number): string => {
		const hours = Math.floor(seconds / 3600);
		const mins = Math.floor((seconds % 3600) / 60);
		return `${hours}h ${mins}m`;
	};

	// Calculate today's total work/rest using a stable day key.
	const todayTotal = sessions.reduce(
		(acc, sess) => {
			const d = new Date(sess.timestamp);
			d.setHours(0, 0, 0, 0);
			if (d.toISOString().slice(0, 10) === todayKey) {
				acc.work += sess.duration;
			}
			return acc;
		},
		{ work: 0, rest: 0 },
	);

	// add today's rest
	restSessions.forEach((sess) => {
		const d = new Date(sess.timestamp);
		d.setHours(0, 0, 0, 0);
		if (d.toISOString().slice(0, 10) === todayKey) {
			todayTotal.rest += sess.duration;
		}
	});

	// Calculate last 7 days
	const last7Days = Array.from({ length: 7 }).map((_, i) => {
		const date = new Date(`${todayKey}T00:00:00.000Z`);
		date.setDate(date.getDate() - i);
		const key = date.toISOString().slice(0, 10);
		const dayWork = sessions
			.filter((sess) => {
				const d = new Date(sess.timestamp);
				d.setHours(0, 0, 0, 0);
				return d.toISOString().slice(0, 10) === key;
			})
			.reduce((sum, sess) => sum + sess.duration, 0);
		const dayRest = restSessions
			.filter((sess) => {
				const d = new Date(sess.timestamp);
				d.setHours(0, 0, 0, 0);
				return d.toISOString().slice(0, 10) === key;
			})
			.reduce((sum, sess) => sum + sess.duration, 0);
		return { date, work: dayWork, rest: dayRest, key };
	});

	// Controls
	const start = () => {
		if (remaining <= 0) {
			resetTimerForMode(modeRef.current);
		}
		setRunning(true);
		if (modeRef.current === 'work' && !activeStartAtRef.current) {
			activeStartAtRef.current = Date.now();
		}
	};
	const pause = () => {
		if (modeRef.current === 'work') {
			flushActiveWork();
		}
		setRunning(false);
	};
	const skip = () => {
		if (mode === 'work') {
			flushActiveWork();
			setMode((workCycleCount + 1) % 4 === 0 ? 'longBreak' : 'break');
			setRemaining(
				(workCycleCount + 1) % 4 === 0
					? durationsRef.current.longBreak
					: durationsRef.current.break,
			);
		} else {
			setMode('work');
			setRemaining(durationsRef.current.work);
			// reset any previous segment; will start again when user presses play
			activeStartAtRef.current = null;
		}
		setRunning(false);
	};

	const reset = () => {
		// Reset current mode to its full duration
		if (modeRef.current === 'work') {
			flushActiveWork();
		}
		resetTimerForMode(modeRef.current);
	};

	// Custom setMode to handle skipping logic
	const setMode = (newMode: 'work' | 'break' | 'longBreak') => {
		setRunning(false);
		// If switching from work to break/longBreak, treat as skip
		if (
			modeRef.current === 'work' &&
			(newMode === 'break' || newMode === 'longBreak')
		) {
			// Optionally record the partial session here if needed
			flushActiveWork();
			// Reset timer for the selected mode
			resetTimerForMode(newMode);
			return;
		}
		// Normal mode switch
		resetTimerForMode(newMode);
		if (newMode !== 'work') {
			activeStartAtRef.current = null;
		}
	};

	// Reset timer for a given mode
	const resetTimerForMode = (mode: 'work' | 'break' | 'longBreak') => {
		const seconds = secondsForMode(mode, durationsRef.current);
		setRemaining(seconds);
		setModeState(mode);
		setRunning(false);
	};

	return (
		<PomodoroContext.Provider
			value={{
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
				sessions,
				resetTimerForMode,
				durations: {
					workMinutes: Math.round(durationsSeconds.work / 60),
					breakMinutes: Math.round(durationsSeconds.break / 60),
					longBreakMinutes: Math.round(durationsSeconds.longBreak / 60),
				},
				setDurations,
			}}
		>
			{children}
		</PomodoroContext.Provider>
	);
};
