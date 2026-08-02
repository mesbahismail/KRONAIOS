'use client';

import * as React from 'react';
import {
	Box,
	Button,
	IconButton,
	Textarea,
	Typography,
	CircularProgress,
} from '@mui/joy';
import { ArrowUpRight, BotMessageSquare, ExternalLink, Mic, MicOff, Send, Settings2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import type { AiChatMessage, AiChatResponseBody } from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';
import {
	loadPersonalProfile,
	loadUserAppSettings,
	saveUserAppSettings,
	type AiAssistantSettings,
} from '@/lib/userAppSettings';
import { supabase } from '@/lib/supabaseClient';
import {
	notifyChallengesUpdated,
	notifyNotesUpdated,
	notifyRemindersUpdated,
	notifyRoutinesUpdated,
	notifyTasksUpdated,
} from '@/lib/kronaDataEvents';
import { showKronaToast } from '@/lib/kronaToast';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';
import {
	DEFAULT_AI_ASSISTANT_NAME,
	getSpeechRecognitionCtor,
	resolveAssistantName,
} from '@/lib/ai/voiceWake';

const AI_PANEL_WIDTH = '25%';
const AI_HISTORY_KEY = 'krona:ai-chat-history';

type SpeechRecognitionResultLike = {
	isFinal: boolean;
	0?: { transcript: string };
};

type SpeechRecognitionEventLike = {
	resultIndex: number;
	results: ArrayLike<SpeechRecognitionResultLike> & {
		length: number;
	};
};

type SpeechRecognitionLike = {
	continuous: boolean;
	interimResults: boolean;
	lang: string;
	start: () => void;
	stop: () => void;
	abort: () => void;
	onresult: ((event: SpeechRecognitionEventLike) => void) | null;
	onerror: ((event?: { error?: string }) => void) | null;
	onend: (() => void) | null;
};

type WakePending = { command: string };

type AiChatContextValue = {
	open: boolean;
	setOpen: (open: boolean) => void;
	toggle: () => void;
	hasAccess: boolean | null;
	refreshAccess: () => Promise<void>;
	assistantName: string;
	setAssistantName: (name: string) => void;
	commandListening: boolean;
	setCommandListening: (listening: boolean) => void;
	queueWakeActivation: (command: string) => void;
	takeWakePending: () => WakePending | null;
	wakeTick: number;
};

const AiChatContext = React.createContext<AiChatContextValue | null>(null);

export function useAiChat() {
	const ctx = React.useContext(AiChatContext);
	if (!ctx) {
		throw new Error('useAiChat must be used within AiChatProvider');
	}
	return ctx;
}

function newMessage(
	role: 'user' | 'assistant',
	content: string,
	actions?: string[],
	views?: AiChatViewLink[],
): AiChatMessage {
	return {
		id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
		role,
		content,
		createdAt: new Date().toISOString(),
		actions,
		views,
	};
}

function formatAssistantText(text: string): string {
	return text
		.replace(/^#{1,6}\s+/gm, '')
		.replace(/\*\*([^*]+)\*\*/g, '$1')
		.replace(/__([^_]+)__/g, '$1')
		.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
		.replace(/^[ \t]*[-*+]\s+/gm, '')
		.replace(/`([^`]+)`/g, '$1')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

function loadHistory(): AiChatMessage[] {
	if (typeof window === 'undefined') return [];
	try {
		const raw = localStorage.getItem(AI_HISTORY_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as AiChatMessage[];
		return Array.isArray(parsed) ? parsed.slice(-40) : [];
	} catch {
		return [];
	}
}

export function AiChatProvider({ children }: { children: React.ReactNode }) {
	const [open, setOpen] = React.useState(false);
	const [hasAccess, setHasAccess] = React.useState<boolean | null>(null);
	const [assistantName, setAssistantName] = React.useState(DEFAULT_AI_ASSISTANT_NAME);
	const [commandListening, setCommandListening] = React.useState(false);
	const [wakeTick, setWakeTick] = React.useState(0);
	const wakePendingRef = React.useRef<WakePending | null>(null);

	const refreshAccess = React.useCallback(async () => {
		try {
			const res = await fetch('/api/subscription/status');
			if (!res.ok) {
				setHasAccess(false);
				return;
			}
			const json = (await res.json()) as {
				hasAccess?: boolean;
				admin?: boolean;
			};
			setHasAccess(Boolean(json.hasAccess || json.admin));
		} catch {
			setHasAccess(false);
		}
	}, []);

	React.useEffect(() => {
		void refreshAccess();
	}, [refreshAccess]);

	React.useEffect(() => {
		void (async () => {
			try {
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;
				const settings = await loadUserAppSettings(user.id);
				setAssistantName(resolveAssistantName(settings.ai?.assistantName));
			} catch {
				/* ignore */
			}
		})();
		const onUpdate = () => {
			void (async () => {
				try {
					const {
						data: { user },
					} = await supabase.auth.getUser();
					if (!user) return;
					const settings = await loadUserAppSettings(user.id);
					setAssistantName(resolveAssistantName(settings.ai?.assistantName));
				} catch {
					/* ignore */
				}
			})();
		};
		window.addEventListener('krona:ai-settings-updated', onUpdate);
		return () =>
			window.removeEventListener('krona:ai-settings-updated', onUpdate);
	}, []);

	const queueWakeActivation = React.useCallback((command: string) => {
		wakePendingRef.current = { command };
		setOpen(true);
		setWakeTick((n) => n + 1);
	}, []);

	const takeWakePending = React.useCallback((): WakePending | null => {
		const pending = wakePendingRef.current;
		wakePendingRef.current = null;
		return pending;
	}, []);

	React.useEffect(() => {
		const root = document.documentElement;
		const syncWidth = () => {
			if (!open) {
				root.style.setProperty('--krona-ai-panel-width', '0px');
				delete root.dataset.aiChatOpen;
				return;
			}
			const mobile = window.matchMedia('(max-width: 899px)').matches;
			// Mobile uses a full-screen overlay; keep the main chrome full width.
			root.style.setProperty(
				'--krona-ai-panel-width',
				mobile ? '0px' : AI_PANEL_WIDTH,
			);
			root.dataset.aiChatOpen = 'true';
		};
		syncWidth();
		window.addEventListener('resize', syncWidth);
		return () => {
			window.removeEventListener('resize', syncWidth);
			root.style.setProperty('--krona-ai-panel-width', '0px');
			delete root.dataset.aiChatOpen;
		};
	}, [open]);

	const value = React.useMemo(
		() => ({
			open,
			setOpen,
			toggle: () => setOpen((prev) => !prev),
			hasAccess,
			refreshAccess,
			assistantName,
			setAssistantName,
			commandListening,
			setCommandListening,
			queueWakeActivation,
			takeWakePending,
			wakeTick,
		}),
		[
			open,
			hasAccess,
			refreshAccess,
			assistantName,
			commandListening,
			queueWakeActivation,
			takeWakePending,
			wakeTick,
		],
	);

	return (
		<AiChatContext.Provider value={value}>
			<Box
				sx={{
					width: '100%',
					maxWidth: '100%',
					boxSizing: 'border-box',
					paddingRight: 'var(--krona-ai-panel-width, 0px)',
					transition:
						'padding-right 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
					minHeight: '100%',
					overflowX: 'clip',
				}}
			>
				{children}
			</Box>
			<AiChatSidebar />
		</AiChatContext.Provider>
	);
}

function AiChatSidebar() {
	const router = useRouter();
	const {
		open,
		setOpen,
		hasAccess,
		refreshAccess,
		assistantName,
		setAssistantName,
		setCommandListening,
		takeWakePending,
		wakeTick,
	} = useAiChat();
	const [messages, setMessages] = React.useState<AiChatMessage[]>([]);
	const [input, setInput] = React.useState('');
	const [sending, setSending] = React.useState(false);
	const [listening, setListening] = React.useState(false);
	const [prefsOpen, setPrefsOpen] = React.useState(false);
	const [preferences, setPreferences] = React.useState('');
	const [tone, setTone] = React.useState<'concise' | 'detailed'>('concise');
	const [voiceEnabled, setVoiceEnabled] = React.useState(true);
	const [voiceSupported, setVoiceSupported] = React.useState(true);
	const [userId, setUserId] = React.useState<string | null>(null);
	const [userEmail, setUserEmail] = React.useState<string | null>(null);
	const [firstName, setFirstName] = React.useState('');
	const [error, setError] = React.useState<string | null>(null);
	const listRef = React.useRef<HTMLDivElement>(null);
	const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
	const voiceBaseRef = React.useRef('');
	const voiceFinalRef = React.useRef('');
	const sendAfterVoiceRef = React.useRef(false);
	const sendMessageRef = React.useRef<(raw?: string) => Promise<void>>(
		async () => undefined,
	);
	const startListeningRef = React.useRef<() => Promise<void>>(async () => undefined);

	React.useEffect(() => {
		const supported = Boolean(getSpeechRecognitionCtor());
		setVoiceSupported(supported);
	}, []);

	React.useEffect(() => {
		setMessages(loadHistory());
	}, []);

	React.useEffect(() => {
		try {
			localStorage.setItem(AI_HISTORY_KEY, JSON.stringify(messages.slice(-40)));
		} catch {
			/* ignore */
		}
	}, [messages]);

	React.useEffect(() => {
		if (!open) {
			setCommandListening(false);
			return;
		}
		void refreshAccess();
		void (async () => {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) return;
			setUserId(user.id);
			setUserEmail(user.email ?? null);
			const meta = user.user_metadata as Record<string, unknown> | undefined;
			const metaFirst =
				(typeof meta?.first_name === 'string' && meta.first_name.trim()) ||
				(typeof meta?.full_name === 'string' &&
					meta.full_name.trim().split(/\s+/)[0]) ||
				(typeof meta?.name === 'string' && meta.name.trim().split(/\s+/)[0]) ||
				'';
			const profile = await loadPersonalProfile(user.id);
			setFirstName(profile?.first_name?.trim() || metaFirst || '');
			const settings = await loadUserAppSettings(user.id);
			const ai = settings.ai ?? {};
			setPreferences(ai.preferences ?? '');
			setTone(ai.tone === 'detailed' ? 'detailed' : 'concise');
			setAssistantName(resolveAssistantName(ai.assistantName));
			// Voice commands are on by default.
			const enabled = ai.voiceEnabled !== false;
			setVoiceEnabled(enabled);
			if (ai.voiceEnabled === undefined) {
				void saveUserAppSettings(
					user.id,
					{ ai: { ...ai, voiceEnabled: true } },
					user.email,
				);
			}
		})();
	}, [open, refreshAccess, setAssistantName, setCommandListening]);

	React.useEffect(() => {
		if (!listRef.current) return;
		listRef.current.scrollTop = listRef.current.scrollHeight;
	}, [messages, sending, open]);

	const openView = React.useCallback(
		(view: AiChatViewLink) => {
			if (view.projectId) {
				try {
					sessionStorage.setItem(
						'krona:projects-focus',
						JSON.stringify({
							projectId: view.projectId,
							taskId: view.taskId ?? null,
						}),
					);
				} catch {
					/* ignore */
				}
			}
			router.push(view.href);
		},
		[router],
	);

	const persistAiSettings = React.useCallback(
		async (patch: AiAssistantSettings) => {
			if (!userId) return;
			const next = {
				assistantName: patch.assistantName ?? assistantName,
				preferences: patch.preferences ?? preferences,
				tone: patch.tone ?? tone,
				voiceEnabled: patch.voiceEnabled ?? voiceEnabled,
			};
			setPreferences(next.preferences ?? '');
			setTone(next.tone ?? 'concise');
			setVoiceEnabled(next.voiceEnabled !== false);
			setAssistantName(resolveAssistantName(next.assistantName));
			await saveUserAppSettings(userId, { ai: next }, userEmail);
			window.dispatchEvent(new Event('krona:ai-settings-updated'));
		},
		[
			userId,
			userEmail,
			preferences,
			tone,
			voiceEnabled,
			assistantName,
			setAssistantName,
		],
	);

	const stopListening = React.useCallback(
		(opts?: { abort?: boolean }) => {
			const recognition = recognitionRef.current;
			recognitionRef.current = null;
			try {
				if (opts?.abort) recognition?.abort();
				else recognition?.stop();
			} catch {
				/* ignore */
			}
			setListening(false);
			setCommandListening(false);
		},
		[setCommandListening],
	);

	const requestMicrophoneAccess = React.useCallback(async (): Promise<boolean> => {
		if (typeof window === 'undefined') return false;
		if (!window.isSecureContext) {
			setError('Voice needs a secure (HTTPS) connection to use the microphone.');
			return false;
		}
		if (!navigator.mediaDevices?.getUserMedia) {
			setError('This browser cannot access the microphone.');
			return false;
		}

		try {
			const permissions = navigator.permissions;
			if (permissions?.query) {
				const status = await permissions.query({
					name: 'microphone' as PermissionName,
				});
				if (status.state === 'denied') {
					setError(
						'Microphone is blocked. Click the lock icon in the address bar → Site settings → allow Microphone, then try again.',
					);
					showKronaToast(
						'Allow the microphone in your browser site settings to use voice commands.',
						{ duration: 7000 },
					);
					return false;
				}
				if (status.state === 'prompt') {
					showKronaToast(
						'Allow microphone access in the browser prompt to use voice commands.',
						{ duration: 5000 },
					);
				}
			} else {
				showKronaToast(
					'Allow microphone access in the browser prompt to use voice commands.',
					{ duration: 5000 },
				);
			}
		} catch {
			showKronaToast(
				'Allow microphone access in the browser prompt to use voice commands.',
				{ duration: 5000 },
			);
		}

		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
				},
			});
			stream.getTracks().forEach((track) => track.stop());
			setError(null);
			return true;
		} catch (err) {
			const name =
				err && typeof err === 'object' && 'name' in err
					? String((err as { name?: string }).name)
					: '';
			if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
				setError(
					'Microphone permission denied. Allow mic access when your browser asks, or enable it in site settings.',
				);
				showKronaToast(
					'Your browser will ask to use the microphone — tap Allow to enable voice commands.',
					{ duration: 7000 },
				);
			} else if (name === 'NotFoundError') {
				setError('No microphone was found on this device.');
			} else {
				setError('Could not access the microphone. Try again.');
			}
			return false;
		}
	}, []);

	const startListening = React.useCallback(async () => {
		if (!voiceEnabled) {
			setError('Turn on voice commands in Settings → AI Configuration.');
			return;
		}
		const SpeechRecognitionCtor = getSpeechRecognitionCtor();
		if (!SpeechRecognitionCtor) {
			setVoiceSupported(false);
			setError('Voice commands need Chrome, Edge, or Safari.');
			return;
		}

		stopListening({ abort: true });
		setError(null);

		const allowed = await requestMicrophoneAccess();
		if (!allowed) return;

		voiceBaseRef.current = input.trim();
		voiceFinalRef.current = '';
		sendAfterVoiceRef.current = true;
		setCommandListening(true);

		const recognition = new SpeechRecognitionCtor();
		recognition.continuous = false;
		recognition.interimResults = true;
		recognition.lang =
			typeof navigator !== 'undefined' && navigator.language
				? navigator.language
				: 'en-US';

		recognition.onresult = (event) => {
			let finalChunk = '';
			let interim = '';
			for (let i = event.resultIndex; i < event.results.length; i += 1) {
				const result = event.results[i];
				const text = result?.[0]?.transcript?.trim() ?? '';
				if (!text) continue;
				if (result.isFinal) finalChunk = `${finalChunk} ${text}`.trim();
				else interim = text;
			}
			if (finalChunk) {
				voiceFinalRef.current = `${voiceFinalRef.current} ${finalChunk}`.trim();
			}
			const composed = [voiceBaseRef.current, voiceFinalRef.current, interim]
				.filter(Boolean)
				.join(' ')
				.trim();
			setInput(composed);
		};

		recognition.onerror = (event) => {
			const code = event?.error ?? '';
			if (code === 'not-allowed' || code === 'service-not-allowed') {
				setError(
					'Microphone permission denied. Allow mic access in your browser, then try again.',
				);
				showKronaToast(
					'Allow microphone access in the browser prompt or site settings to use voice.',
					{ duration: 7000 },
				);
			} else if (code && code !== 'aborted' && code !== 'no-speech') {
				setError('Could not capture voice. Try again.');
			}
			sendAfterVoiceRef.current =
				code === 'no-speech' ? false : sendAfterVoiceRef.current;
			setListening(false);
			setCommandListening(false);
			recognitionRef.current = null;
		};

		recognition.onend = () => {
			recognitionRef.current = null;
			setListening(false);
			setCommandListening(false);
			const spoken = voiceFinalRef.current.trim();
			const full = [voiceBaseRef.current, spoken].filter(Boolean).join(' ').trim();
			if (spoken) setInput(full);
			if (sendAfterVoiceRef.current && full) {
				sendAfterVoiceRef.current = false;
				void sendMessageRef.current(full);
			}
		};

		recognitionRef.current = recognition;
		try {
			recognition.start();
			setListening(true);
		} catch {
			setError('Could not start voice capture. Try again.');
			setListening(false);
			setCommandListening(false);
			recognitionRef.current = null;
		}
	}, [
		input,
		requestMicrophoneAccess,
		setCommandListening,
		stopListening,
		voiceEnabled,
	]);

	startListeningRef.current = startListening;

	const sendMessage = React.useCallback(
		async (raw?: string) => {
			const text = (raw ?? input).trim();
			if (!text || sending) return;
			if (hasAccess === false) {
				router.push('/subscribe?feature=ai');
				return;
			}
			setError(null);
			setInput('');
			sendAfterVoiceRef.current = false;
			stopListening({ abort: true });
			const userMessage = newMessage('user', text);
			const history = [...messages, userMessage];
			setMessages(history);
			setSending(true);
			try {
				const res = await fetch('/api/ai/chat', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						messages: history.map((m) => ({
							role: m.role,
							content: m.content,
						})),
						preferences,
					}),
				});
				const json = (await res.json()) as AiChatResponseBody & {
					code?: string;
				};
				if (!res.ok) {
					if (res.status === 403 || json.code === 'premium_required') {
						void refreshAccess();
						router.push('/subscribe?feature=ai');
					}
					throw new Error(json.error || 'Could not reach Krona AI.');
				}
				if (json.preferences) {
					setPreferences(json.preferences);
					if (userId) {
						void saveUserAppSettings(
							userId,
							{ ai: { preferences: json.preferences, tone, voiceEnabled } },
							userEmail,
						);
					}
				}
				setMessages((prev) => [
					...prev,
					newMessage(
						'assistant',
						json.reply || 'Done.',
						json.actions,
						json.views,
					),
				]);
				if (json.actions?.length || json.views?.length) {
					notifyTasksUpdated();
					notifyNotesUpdated();
					notifyRemindersUpdated();
					notifyRoutinesUpdated();
					notifyChallengesUpdated();
				}
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Something went wrong.');
				setMessages((prev) => [
					...prev,
					newMessage(
						'assistant',
						'I could not complete that request. Please try again.',
					),
				]);
			} finally {
				setSending(false);
			}
		},
		[
			input,
			sending,
			hasAccess,
			messages,
			preferences,
			router,
			stopListening,
			userId,
			userEmail,
			tone,
			voiceEnabled,
			refreshAccess,
		],
	);

	sendMessageRef.current = sendMessage;

	React.useEffect(() => {
		if (!open || wakeTick < 1) return;
		const pending = takeWakePending();
		if (!pending) return;
		const timer = window.setTimeout(() => {
			const command = pending.command.trim();
			if (command) {
				void sendMessageRef.current(command);
			} else {
				void startListeningRef.current();
			}
		}, 350);
		return () => window.clearTimeout(timer);
	}, [open, takeWakePending, wakeTick]);

	if (!open) return null;

	const locked = hasAccess === false;
	const displayName = resolveAssistantName(assistantName);

	return (
		<Box
			component="aside"
			aria-label={`${displayName} AI chat`}
			sx={{
				position: 'fixed',
				top: 0,
				right: 0,
				width: { xs: '100vw', md: AI_PANEL_WIDTH },
				height: '100vh',
				zIndex: 1400,
				display: 'flex',
				flexDirection: 'column',
				// Match Krona app background (same gradient as Background)
				background: 'var(--krona-bg-gradient)',
				backgroundAttachment: 'fixed',
				borderLeft: '1px solid var(--krona-surface-border)',
				animation: 'kronaAiPanelIn 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
				'@keyframes kronaAiPanelIn': {
					from: { transform: 'translateX(100%)' },
					to: { transform: 'translateX(0)' },
				},
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 1,
					px: 2,
					py: 1.5,
					borderBottom: '1px solid var(--krona-surface-border)',
					minHeight: 'var(--krona-top-height, 60px)',
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
					<BotMessageSquare size={16} color="var(--krona-text)" />
					<Typography
						level="title-sm"
						sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
					>
						{displayName}
					</Typography>
					<Typography
						level="body-xs"
						sx={{
							color: 'var(--krona-text-muted)',
							border: '1px solid var(--krona-surface-border)',
							borderRadius: '999px',
							px: 0.75,
							py: 0.15,
							fontSize: 10,
							fontWeight: 600,
						}}
					>
						PRO
					</Typography>
				</Box>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
					<IconButton
						size="sm"
						aria-label="AI preferences"
						onClick={() => setPrefsOpen((v) => !v)}
						sx={kronaSecondaryIconButtonSx}
					>
						<Settings2 size={16} />
					</IconButton>
					<IconButton
						size="sm"
						aria-label="Close AI chat"
						onClick={() => setOpen(false)}
						sx={kronaSecondaryIconButtonSx}
					>
						<X size={16} />
					</IconButton>
				</Box>
			</Box>

			{prefsOpen ? (
				<Box
					sx={{
						px: 2,
						py: 1.5,
						borderBottom: '1px solid var(--krona-surface-border)',
						display: 'flex',
						flexDirection: 'column',
						gap: 1,
					}}
				>
					<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
						Preferences {displayName} should remember
					</Typography>
					<Textarea
						minRows={3}
						value={preferences}
						onChange={(e) => setPreferences(e.target.value)}
						placeholder="e.g. Prefer morning deep work, keep routines short…"
						sx={{
							bgcolor: 'var(--krona-secondary-bg)',
							'--Textarea-focusedHighlight': 'var(--krona-surface-border)',
						}}
					/>
					<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
						<Button
							size="sm"
							variant={tone === 'concise' ? 'solid' : 'plain'}
							onClick={() => void persistAiSettings({ tone: 'concise' })}
						>
							Concise
						</Button>
						<Button
							size="sm"
							variant={tone === 'detailed' ? 'solid' : 'plain'}
							onClick={() => void persistAiSettings({ tone: 'detailed' })}
						>
							Detailed
						</Button>
						<Button
							size="sm"
							variant={voiceEnabled ? 'solid' : 'plain'}
							disabled={!voiceSupported}
							onClick={() =>
								void persistAiSettings({ voiceEnabled: !voiceEnabled })
							}
						>
							Voice {voiceEnabled ? 'on' : 'off'}
						</Button>
						<Button
							size="sm"
							variant="soft"
							onClick={() => void persistAiSettings({ preferences })}
						>
							Save preferences
						</Button>
					</Box>
					{!voiceSupported ? (
						<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
							Voice commands need Chrome, Edge, or Safari.
						</Typography>
					) : null}
				</Box>
			) : null}

			{locked ? (
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 1.5,
						px: 3,
						textAlign: 'center',
					}}
				>
					<BotMessageSquare size={28} color="var(--krona-text-muted)" />
					<Typography level="title-md" sx={{ color: 'var(--krona-text)' }}>
						Krona AI is Pro
					</Typography>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
						Upgrade to create projects, routines, notes, and more with chat or
						voice.
					</Typography>
					<Button
						onClick={() => router.push('/subscribe?feature=ai')}
						sx={{ mt: 1 }}
					>
						Upgrade to Pro
					</Button>
				</Box>
			) : (
				<>
					<Box
						ref={listRef}
						sx={{
							flex: 1,
							overflowY: 'auto',
							px: 2,
							py: 2,
							display: 'flex',
							flexDirection: 'column',
							gap: 1.5,
						}}
					>
						{messages.length === 0 ? (
							<Box
								sx={{
									flex: 1,
									minHeight: 0,
									display: 'flex',
									flexDirection: 'column',
								}}
							>
								<Box
									sx={{
										flex: 1,
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										justifyContent: 'center',
										textAlign: 'center',
										px: 1,
										py: 2,
									}}
								>
									<Box sx={{ mb: 2 }}>
										<Logo width={40} height={40} variant="app" />
									</Box>
									<Typography
										level="title-md"
										sx={{
											color: 'var(--krona-text)',
											fontWeight: 600,
										}}
									>
										How can I help you today
										{firstName ? `, ${firstName}` : ''}?
									</Typography>
								</Box>
								<Box
									sx={{
										display: 'flex',
										flexDirection: 'column',
										gap: 0.75,
										pb: 0.5,
										mt: 'auto',
									}}
								>
									{(
										[
											{
												emoji: '📁',
												text: 'Create a project called Launch with 3 tasks',
											},
											{
												emoji: '🗓️',
												text: 'Generate a weekday deep-work routine',
											},
											{
												emoji: '📝',
												text: 'Add a note titled Weekly review',
											},
										] as const
									).map((suggestion) => (
										<Box
											key={suggestion.text}
											component="button"
											type="button"
											onClick={() => void sendMessage(suggestion.text)}
											sx={{
												display: 'flex',
												alignItems: 'center',
												gap: 1,
												width: '100%',
												m: 0,
												px: 1.25,
												py: 0.65,
												borderRadius: '12px',
												cursor: 'pointer',
												appearance: 'none',
												WebkitAppearance: 'none',
												font: 'inherit',
												textAlign: 'left',
												color: 'var(--krona-text)',
												bgcolor: 'var(--krona-secondary-bg)',
												border: '1px solid var(--krona-surface-border)',
												'&:hover': {
													bgcolor: 'rgba(255,255,255,0.08)',
												},
											}}
										>
											<Box
												component="span"
												sx={{
													fontSize: 14,
													lineHeight: 1,
													flexShrink: 0,
												}}
												aria-hidden
											>
												{suggestion.emoji}
											</Box>
											<Box
												component="span"
												sx={{
													flex: 1,
													minWidth: 0,
													fontSize: 13,
													fontWeight: 500,
													lineHeight: 1.3,
													textAlign: 'left',
													whiteSpace: 'normal',
												}}
											>
												{suggestion.text}
											</Box>
											<Box
												component="span"
												sx={{
													display: 'inline-flex',
													flexShrink: 0,
													color: 'var(--krona-text)',
												}}
											>
												<ArrowUpRight size={14} />
											</Box>
										</Box>
									))}
								</Box>
							</Box>
						) : null}
						{messages.map((message) => (
							<Box
								key={message.id}
								sx={{
									alignSelf:
										message.role === 'user' ? 'flex-end' : 'flex-start',
									maxWidth: '92%',
									...(message.role === 'user'
										? {
												px: 1.5,
												py: 1,
												borderRadius: '14px',
												bgcolor: 'rgba(99, 140, 255, 0.22)',
												border: '1px solid var(--krona-surface-border)',
											}
										: {
												px: 0.25,
												py: 0.25,
												bgcolor: 'transparent',
												border: 'none',
											}),
								}}
							>
								<Typography
									level="body-sm"
									sx={{
										color: 'var(--krona-text)',
										whiteSpace: 'pre-wrap',
										wordBreak: 'break-word',
										...(message.role === 'assistant'
											? { opacity: 0.95, lineHeight: 1.5 }
											: null),
									}}
								>
									{message.role === 'assistant'
										? formatAssistantText(message.content)
										: message.content}
								</Typography>
								{message.actions?.length ? (
									<Box sx={{ mt: 0.75 }}>
										{message.actions.map((action) => (
											<Typography
												key={action}
												level="body-xs"
												sx={{ color: 'var(--krona-text-muted)' }}
											>
												• {action}
											</Typography>
										))}
									</Box>
								) : null}
								{message.views?.length ? (
									<Box
										sx={{
											mt: 1,
											display: 'flex',
											flexWrap: 'wrap',
											gap: 0.75,
										}}
									>
										{message.views.map((view) => (
											<Button
												key={`${view.kind}-${view.href}`}
												size="sm"
												variant="soft"
												onClick={() => openView(view)}
												startDecorator={<ExternalLink size={12} />}
												sx={{
													fontSize: 12,
													fontWeight: 600,
													color: 'var(--krona-text)',
													bgcolor: 'rgba(255,255,255,0.06)',
													border: '1px solid var(--krona-surface-border)',
													'&:hover': {
														bgcolor: 'rgba(255,255,255,0.1)',
													},
												}}
											>
												{view.label.startsWith('View ')
													? view.label
													: `View ${view.label}`}
											</Button>
										))}
									</Box>
								) : null}
							</Box>
						))}
						{sending ? (
							<Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
								<CircularProgress size="sm" />
								<Typography
									level="body-xs"
									sx={{ color: 'var(--krona-text-muted)' }}
								>
									Working…
								</Typography>
							</Box>
						) : null}
					</Box>

					{error ? (
						<Typography
							level="body-xs"
							sx={{ color: '#f87171', px: 2, pb: 1 }}
						>
							{error}
						</Typography>
					) : null}

					<Box
						sx={{
							borderTop: '1px solid var(--krona-surface-border)',
							px: 1.5,
							pt: 1.25,
							pb: 1.25,
							display: 'flex',
							flexDirection: 'column',
							gap: 1,
							flexShrink: 0,
						}}
					>
						<Textarea
							minRows={1}
							maxRows={8}
							value={input}
							disabled={sending}
							placeholder={
								listening
									? 'Listening…'
									: `Tell ${displayName} what to do…`
							}
							onChange={(e) => setInput(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter' && !e.shiftKey) {
									e.preventDefault();
									void sendMessage();
								}
							}}
							sx={{
								width: '100%',
								p: 0,
								border: 'none',
								boxShadow: 'none',
								bgcolor: 'transparent',
								'--Textarea-focusedHighlight': 'transparent',
								'--Textarea-focusedThickness': '0px',
								'--Textarea-paddingInline': '0px',
								'--Textarea-paddingBlock': '0px',
								'&:hover': {
									border: 'none',
									bgcolor: 'transparent',
								},
								'&.Mui-focused': {
									border: 'none',
									boxShadow: 'none',
									bgcolor: 'transparent',
								},
								'& textarea': {
									color: 'var(--krona-text)',
									fontSize: 14,
									lineHeight: 1.5,
									resize: 'none',
								},
							}}
						/>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'flex-end',
								gap: 0.75,
								flexShrink: 0,
							}}
						>
							{voiceSupported ? (
								<IconButton
									size="sm"
									aria-label={listening ? 'Stop voice' : 'Voice command'}
									disabled={sending || !voiceEnabled}
									onClick={() => {
										if (listening) {
											sendAfterVoiceRef.current = false;
											stopListening({ abort: true });
											return;
										}
										void startListening();
									}}
									sx={{
										...kronaSecondaryIconButtonSx,
										color: listening ? '#f87171' : undefined,
										opacity: voiceEnabled ? 1 : 0.45,
									}}
								>
									{listening ? <MicOff size={16} /> : <Mic size={16} />}
								</IconButton>
							) : null}
							<IconButton
								size="sm"
								aria-label="Send"
								disabled={sending || !input.trim()}
								onClick={() => void sendMessage()}
								sx={kronaSecondaryIconButtonSx}
							>
								<Send size={16} />
							</IconButton>
						</Box>
					</Box>
				</>
			)}
		</Box>
	);
}
