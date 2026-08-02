'use client';

import * as React from 'react';
import { Box, Button, IconButton, Typography } from '@mui/joy';
import { BotMessageSquare, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { useAiChat } from '@/components/ai/AiChatProvider';
import type { AiHint } from '@/lib/ai/hints';
import { showKronaAiToast } from '@/lib/kronaToast';
import {
	playNotificationSound,
	primeNotificationAudio,
} from '@/lib/notificationSound';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';
import { loadUserAppSettings } from '@/lib/userAppSettings';
import { supabase } from '@/lib/supabaseClient';

const SEEN_KEY = 'krona:ai-hints-seen';
const DAILY_COUNT_KEY = 'krona:ai-hints-daily';
const MAX_HINTS_PER_DAY = 3;
const FIRST_DELAY_MS = 45_000;
const INTERVAL_MS = 12 * 60_000;

function todayKey(): string {
	const d = new Date();
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

function loadSeenIds(): string[] {
	try {
		const raw = localStorage.getItem(SEEN_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as string[];
		return Array.isArray(parsed) ? parsed.slice(-80) : [];
	} catch {
		return [];
	}
}

function rememberSeen(id: string) {
	const next = [...loadSeenIds().filter((x) => x !== id), id].slice(-80);
	try {
		localStorage.setItem(SEEN_KEY, JSON.stringify(next));
	} catch {
		/* ignore */
	}
}

function getDailyHintCount(): number {
	try {
		const raw = localStorage.getItem(DAILY_COUNT_KEY);
		if (!raw) return 0;
		const parsed = JSON.parse(raw) as { date?: string; count?: number };
		if (parsed?.date !== todayKey()) return 0;
		return typeof parsed.count === 'number' ? Math.max(0, parsed.count) : 0;
	} catch {
		return 0;
	}
}

function canShowHintToday(): boolean {
	return getDailyHintCount() < MAX_HINTS_PER_DAY;
}

function recordDailyHintShown() {
	const count = getDailyHintCount() + 1;
	try {
		localStorage.setItem(
			DAILY_COUNT_KEY,
			JSON.stringify({ date: todayKey(), count }),
		);
	} catch {
		/* ignore */
	}
}

function stopSpeaking() {
	try {
		window.speechSynthesis?.cancel();
	} catch {
		/* ignore */
	}
}

function speakHint(hint: AiHint) {
	if (typeof window === 'undefined' || !window.speechSynthesis) return;
	try {
		stopSpeaking();
		const utterance = new SpeechSynthesisUtterance(
			`${hint.title}. ${hint.body}`,
		);
		utterance.rate = 1.02;
		utterance.pitch = 1;
		utterance.volume = 0.9;
		const voices = window.speechSynthesis.getVoices();
		const preferred =
			voices.find(
				(v) =>
					/en(-|_)US/i.test(v.lang) && /female|samantha|google/i.test(v.name),
			) || voices.find((v) => /^en/i.test(v.lang));
		if (preferred) utterance.voice = preferred;
		window.speechSynthesis.speak(utterance);
	} catch {
		/* ignore */
	}
}

function VoiceBars({ active }: { active: boolean }) {
	return (
		<Box
			aria-hidden
			sx={{
				display: 'flex',
				alignItems: 'flex-end',
				gap: '2px',
				height: 14,
				ml: 0.75,
			}}
		>
			{[0, 1, 2, 3].map((i) => (
				<Box
					key={i}
					sx={{
						width: 2.5,
						borderRadius: 999,
						bgcolor: 'rgba(99, 140, 255, 0.95)',
						height: active ? undefined : 4,
						animation: active
							? `kronaAiVoiceBar 0.85s ease-in-out ${i * 0.12}s infinite`
							: 'none',
						'@keyframes kronaAiVoiceBar': {
							'0%, 100%': { height: 4 },
							'50%': { height: 12 + (i % 2) * 2 },
						},
					}}
				/>
			))}
		</Box>
	);
}

/**
 * Proactive Krona AI toaster tips while the app tab is visible.
 * Tips are short, data-backed (tasks, routine, challenges, focus), with voice.
 */
export default function AiHintsAlerts() {
	const router = useRouter();
	const { hasAccess, setOpen: setAiOpen, assistantName } = useAiChat();
	const inFlightRef = React.useRef(false);
	const visibleToastIdRef = React.useRef<string | null>(null);
	const [hintsEnabled, setHintsEnabled] = React.useState(true);
	const displayName = assistantName?.trim() || 'Krona AI';

	React.useEffect(() => {
		const load = async () => {
			try {
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;
				const settings = await loadUserAppSettings(user.id);
				setHintsEnabled(settings.ai?.hintsEnabled !== false);
			} catch {
				/* ignore */
			}
		};
		void load();
		const onUpdate = () => void load();
		window.addEventListener('krona:ai-settings-updated', onUpdate);
		return () =>
			window.removeEventListener('krona:ai-settings-updated', onUpdate);
	}, []);

	const openHintView = React.useCallback(
		(hint: AiHint) => {
			stopSpeaking();
			if (hint.view?.projectId) {
				try {
					sessionStorage.setItem(
						'krona:projects-focus',
						JSON.stringify({
							projectId: hint.view.projectId,
							taskId: hint.view.taskId ?? null,
						}),
					);
				} catch {
					/* ignore */
				}
			}
			if (hint.view?.href) {
				router.push(hint.view.href);
				return;
			}
			setAiOpen(true);
		},
		[router, setAiOpen],
	);

	const showHintToast = React.useCallback(
		(hint: AiHint) => {
			if (visibleToastIdRef.current) {
				toast.dismiss(visibleToastIdRef.current);
			}
			rememberSeen(hint.id);
			recordDailyHintShown();
			primeNotificationAudio();
			playNotificationSound('reminder');
			speakHint(hint);

			const id = showKronaAiToast(
				(t) => (
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.5,
							width: 'max-content',
							maxWidth: 'calc(100vw - 32px)',
							px: 2,
							py: 1.5,
							borderRadius: '16px',
							background: 'rgba(255, 255, 255, 0.08)',
							border: '1px solid rgba(255, 255, 255, 0.16)',
							boxShadow: '0 12px 40px rgba(0, 0, 0, 0.18)',
							color: 'var(--krona-text)',
							backdropFilter: 'blur(32px) saturate(200%)',
							WebkitBackdropFilter: 'blur(32px) saturate(200%)',
							fontFamily: 'Poppins, sans-serif',
						}}
					>
						<Box
							sx={{
								width: 32,
								height: 32,
								borderRadius: '999px',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								flexShrink: 0,
								bgcolor: 'rgba(255,255,255,0.06)',
								border: '1px solid rgba(255,255,255,0.14)',
							}}
						>
							<BotMessageSquare size={15} color="var(--krona-text)" />
						</Box>
						<Box sx={{ minWidth: 0, maxWidth: 320 }}>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 0.5,
									mb: 0.2,
								}}
							>
								<Typography
									level="body-xs"
									sx={{
										color: 'var(--krona-text-muted)',
										fontWeight: 600,
										fontSize: 11,
									}}
								>
									{displayName}
								</Typography>
								<VoiceBars active />
							</Box>
							<Typography
								level="body-sm"
								sx={{
									color: 'var(--krona-text)',
									fontWeight: 600,
									fontSize: 14,
									lineHeight: 1.25,
								}}
							>
								{hint.title}
							</Typography>
							<Typography
								level="body-sm"
								sx={{
									color: 'var(--krona-text-muted)',
									fontSize: 13,
									lineHeight: 1.35,
									mt: 0.15,
								}}
							>
								{hint.body}
							</Typography>
						</Box>
						<Button
							size="sm"
							variant="plain"
							onClick={() => {
								toast.dismiss(t.id);
								visibleToastIdRef.current = null;
								openHintView(hint);
							}}
							sx={{
								color: 'var(--krona-text)',
								minHeight: 32,
								px: 1.5,
								borderRadius: '999px',
								fontWeight: 500,
								fontSize: 14,
								textTransform: 'none',
								border: '1px solid rgba(255,255,255,0.16)',
								flexShrink: 0,
								'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
							}}
						>
							{hint.cta || 'View'}
						</Button>
						<IconButton
							size="sm"
							aria-label="Dismiss"
							onClick={() => {
								stopSpeaking();
								toast.dismiss(t.id);
								visibleToastIdRef.current = null;
							}}
							sx={{
								...kronaSecondaryIconButtonSx,
								width: 28,
								height: 28,
								flexShrink: 0,
							}}
						>
							<X size={14} />
						</IconButton>
					</Box>
				),
				{
					id: `ai-hint-${hint.id}`,
					duration: 10_000,
				},
			);
			visibleToastIdRef.current = String(id);
		},
		[openHintView, displayName],
	);

	const fetchHint = React.useCallback(async () => {
		if (hasAccess !== true) return;
		if (!hintsEnabled) return;
		if (document.visibilityState === 'hidden') return;
		if (!canShowHintToday()) return;
		if (inFlightRef.current) return;
		inFlightRef.current = true;
		try {
			const res = await fetch('/api/ai/hints', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ seenIds: loadSeenIds() }),
			});
			if (!res.ok) return;
			if (!canShowHintToday()) return;
			const json = (await res.json()) as { hint?: AiHint | null };
			if (json.hint) showHintToast(json.hint);
		} catch {
			/* ignore */
		} finally {
			inFlightRef.current = false;
		}
	}, [hasAccess, hintsEnabled, showHintToast]);

	React.useEffect(() => {
		if (hasAccess !== true || !hintsEnabled) return;

		let cancelled = false;
		let intervalId: number | undefined;
		const firstTimer = window.setTimeout(() => {
			if (cancelled) return;
			void fetchHint();
			intervalId = window.setInterval(() => {
				void fetchHint();
			}, INTERVAL_MS);
		}, FIRST_DELAY_MS);

		const onVisible = () => {
			if (document.visibilityState === 'visible') void fetchHint();
			else stopSpeaking();
		};
		document.addEventListener('visibilitychange', onVisible);

		return () => {
			cancelled = true;
			window.clearTimeout(firstTimer);
			if (intervalId) window.clearInterval(intervalId);
			document.removeEventListener('visibilitychange', onVisible);
			stopSpeaking();
		};
	}, [hasAccess, hintsEnabled, fetchHint]);

	return null;
}
