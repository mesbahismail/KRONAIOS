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

/**
 * Proactive Krona AI toaster tips while the app tab is visible.
 * Tips are short and data-backed (tasks, routine, challenges, focus).
 */
export default function AiHintsAlerts() {
	const router = useRouter();
	const { hasAccess, setOpen: setAiOpen } = useAiChat();
	const inFlightRef = React.useRef(false);
	const visibleToastIdRef = React.useRef<string | null>(null);
	const [hintsEnabled, setHintsEnabled] = React.useState(true);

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

			const id = showKronaAiToast(
				(t) => (
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: {
								xs: 'auto minmax(0, 1fr) auto',
								sm: 'auto minmax(0, 1fr) auto auto',
							},
							gridTemplateAreas: {
								xs: `
									"icon text close"
									"cta cta cta"
								`,
								sm: `"icon text cta close"`,
							},
							alignItems: 'center',
							columnGap: 1.5,
							rowGap: { xs: 1.25, sm: 0 },
							width: { xs: 'calc(100vw - 32px)', sm: 'max-content' },
							maxWidth: 'calc(100vw - 32px)',
							px: 2,
							py: 1.5,
							borderRadius: '20px',
							background: 'var(--krona-dropdown-bg)',
								border: '1px solid var(--krona-surface-border)',
							boxShadow: '0 12px 40px rgba(0, 0, 0, 0.18)',
							color: 'var(--krona-text)',
							backdropFilter: 'blur(32px) saturate(200%)',
							WebkitBackdropFilter: 'blur(32px) saturate(200%)',
							fontFamily: 'Poppins, sans-serif',
						}}
					>
						<Box
							sx={{
								gridArea: 'icon',
								width: 32,
								height: 32,
								borderRadius: '999px',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								flexShrink: 0,
								bgcolor: 'var(--krona-overlay-hover)',
								border: '1px solid var(--krona-surface-border)',
							}}
						>
							<BotMessageSquare size={15} color="var(--krona-text)" />
						</Box>
						<Box sx={{ gridArea: 'text', minWidth: 0, maxWidth: { sm: 320 } }}>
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
								gridArea: 'cta',
								color: 'var(--krona-text)',
								minHeight: 32,
								px: 1.5,
								borderRadius: '999px',
								fontWeight: 500,
								fontSize: 14,
								textTransform: 'none',
								border: '1px solid var(--krona-surface-border)',
								flexShrink: 0,
								justifySelf: { xs: 'stretch', sm: 'auto' },
								width: { xs: '100%', sm: 'auto' },
								'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
							}}
						>
							{hint.cta || 'View'}
						</Button>
						<IconButton
							size="sm"
							aria-label="Dismiss"
							onClick={() => {
								toast.dismiss(t.id);
								visibleToastIdRef.current = null;
							}}
							sx={{
								gridArea: 'close',
								...kronaSecondaryIconButtonSx,
								width: 28,
								height: 28,
								flexShrink: 0,
								alignSelf: 'start',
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
		[openHintView],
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
		};
		document.addEventListener('visibilitychange', onVisible);

		return () => {
			cancelled = true;
			window.clearTimeout(firstTimer);
			if (intervalId) window.clearInterval(intervalId);
			document.removeEventListener('visibilitychange', onVisible);
		};
	}, [hasAccess, hintsEnabled, fetchHint]);

	return null;
}
