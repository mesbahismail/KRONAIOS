'use client';

import * as React from 'react';
import {
	Box,
	Button,
	Dropdown,
	IconButton,
	Menu,
	MenuButton,
	MenuItem,
	Textarea,
	Tooltip,
	Typography,
	CircularProgress,
} from '@mui/joy';
import {
	ArrowLeft,
	ArrowUpRight,
	AudioLines,
	BotMessageSquare,
	FileText,
	Folder,
	FolderKanban,
	Grip,
	Image as ImageIcon,
	Mic,
	MicOff,
	Paperclip,
	Pause,
	Send,
	History,
	Settings2,
	Trash2,
	X,
	Zap,
	Copy,
	Check,
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import Logo from '@/components/Logo';
import AiChatEntityRow from '@/components/ai/AiChatEntityRow';
import AiUsagePie from '@/components/ai/AiUsagePie';
import { KronaLayoutModeProvider } from '@/components/KronaLayoutModeProvider';
import type {
	AiChatMessage,
	AiChatResponseBody,
	AiChatStreamEvent,
	AiClientEffect,
	AiProjectAssignmentPrompt,
	AiUsageMeter,
} from '@/lib/ai/types';
import type { AiChatViewLink } from '@/lib/ai/viewLinks';
import { applyKronaTheme, toggleKronaTheme } from '@/lib/kronaTheme';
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
import {
	kronaNavBarSx,
	kronaPrimaryButtonSx,
	kronaPrimaryIconButtonSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';
import {
	ASSISTANT_TTS_FAILED_EVENT,
	DEFAULT_AI_ASSISTANT_NAME,
	getSpeechRecognitionCtor,
	requestMicrophoneAccess as requestMicAccess,
	resolveAssistantName,
	speakAssistantReply,
	stopAssistantSpeech,
	unlockAssistantAudio,
} from '@/lib/ai/voiceWake';
import { canUseAiVoiceCommands } from '@/lib/ai/voiceCommandAccess';
import { buildSpokenAssistantLine } from '@/lib/ai/spokenReply';
import { useAppRuntimeActive } from '@/app/AppRuntimeActiveContext';
import {
	DEFAULT_OPENAI_TTS_VOICE,
	resolveOpenAiTtsVoice,
} from '@/lib/ai/openaiTts';
import {
	MAX_ATTACHED_PROJECTS,
	dataTransferHasKronaProject,
	parseKronaProjectDragData,
} from '@/lib/ai/attachContext';
import {
	AI_FILE_ACCEPT,
	MAX_LOCAL_ATTACHMENTS,
	type AiLocalFolderAttachment,
	collectLocalFilesFromDataTransfer,
	collectLocalFilesFromFileList,
	dataTransferHasFiles,
} from '@/lib/ai/localAttach';
import {
	MAX_MEDIA_ATTACHMENTS,
	type AiMediaAttachment,
	fileListHasMedia,
	prepareMediaFiles,
} from '@/lib/ai/mediaAttach';
import { kronaMenuItemSx, kronaMenuSx } from '@/lib/kronaStyles';
import {
	clearActiveConversation,
	clearAllAiHistoryStorage,
	conversationTitle,
	deleteConversation,
	deleteConversationRemote,
	formatConversationTime,
	hydrateConversationsFromCloud,
	loadActiveConversation,
	loadConversations,
	newAiConversationId,
	persistConversationRemote,
	saveActiveConversation,
	upsertConversation,
	type AiChatConversation,
} from '@/lib/ai/chatHistory';

const AI_PANEL_WIDTH_DEFAULT_PCT = 25;
const AI_PANEL_WIDTH_STORAGE_KEY = 'krona:ai-panel-width-pct';
const AI_SESSION_RESET_EVENT = 'krona:ai-session-reset';

function loadPanelWidthPct(): number {
	try {
		const stored = Number(localStorage.getItem(AI_PANEL_WIDTH_STORAGE_KEY));
		if (Number.isFinite(stored) && stored >= 15 && stored <= 80) {
			return stored;
		}
	} catch {
		/* ignore */
	}
	return AI_PANEL_WIDTH_DEFAULT_PCT;
}

function clampPanelWidthPct(pct: number, viewportWidth: number): number {
	const minPct = Math.min(40, Math.max(18, (260 / viewportWidth) * 100));
	const maxPct = Math.min(
		75,
		Math.max(minPct, ((viewportWidth - 320) / viewportWidth) * 100),
	);
	return Math.min(maxPct, Math.max(minPct, pct));
}

function isAiDesktopViewport(): boolean {
	return !window.matchMedia('(max-width: 899px)').matches;
}

function dataTransferHasAiAttachPayload(dataTransfer: DataTransfer): boolean {
	return (
		dataTransferHasKronaProject(dataTransfer) ||
		dataTransferHasFiles(dataTransfer)
	);
}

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
	applyDesktopPanelWidth: (pct: number) => void;
	persistPanelWidth: () => void;
	resetPanelWidth: () => void;
	/** Open chat (if needed) and seed the composer with a note excerpt + blank line. */
	composeWithReference: (text: string) => void;
	composerSeed: string | null;
	clearComposerSeed: () => void;
};

const AiChatContext = React.createContext<AiChatContextValue | null>(null);

export function useAiChat() {
	const ctx = React.useContext(AiChatContext);
	if (!ctx) {
		throw new Error('useAiChat must be used within AiChatProvider');
	}
	return ctx;
}

const DEFAULT_ATTACH_PROMPT = 'Describe and analyze the attached files.';
const MAX_NOTE_REFERENCE_CHARS = 6000;

export function buildNoteReferenceDraft(text: string): string {
	const excerpt = text.trim().slice(0, MAX_NOTE_REFERENCE_CHARS);
	return excerpt ? `From notes:\n${excerpt}\n\n` : '';
}

function isAiChatSseResponse(res: Response): boolean {
	return (res.headers.get('content-type') || '').includes('text/event-stream');
}

async function readAiChatHttpError(res: Response): Promise<{
	error: string;
	code?: string;
	usage?: AiUsageMeter;
}> {
	const text = await res.text();
	const trimmed = text.trim();
	if (!trimmed) return { error: 'Could not reach Krona AI.' };
	if (trimmed.startsWith('data:')) {
		let error = 'Could not reach Krona AI.';
		let code: string | undefined;
		let usage: AiUsageMeter | undefined;
		for (const line of trimmed.split('\n')) {
			const row = line.trim();
			if (!row.startsWith('data:')) continue;
			const data = row.slice(5).trim();
			if (!data) continue;
			try {
				const event = JSON.parse(data) as AiChatStreamEvent;
				if (event.type === 'error') {
					error = event.error || error;
					code = event.code;
				}
				if (event.type === 'meta' && event.usage) usage = event.usage;
			} catch {
				/* ignore malformed stream chunks */
			}
		}
		return { error, code, usage };
	}
	try {
		const json = JSON.parse(trimmed) as {
			error?: string;
			code?: string;
			usage?: AiUsageMeter;
		};
		return {
			error: json.error || 'Could not reach Krona AI.',
			code: json.code,
			usage: json.usage,
		};
	} catch {
		return { error: 'Could not reach Krona AI.' };
	}
}

function friendlyAiErrorMessage(err: unknown): string {
	const message = err instanceof Error ? err.message.trim() : '';
	if (
		!message ||
		/unexpected token/i.test(message) ||
		/not valid JSON/i.test(message) ||
		/failed to execute 'json'/i.test(message)
	) {
		return 'Could not reach Krona AI. Please try again.';
	}
	return message;
}

async function readAiChatSse(
	body: ReadableStream<Uint8Array>,
	signal: AbortSignal,
	onEvent: (event: AiChatStreamEvent) => boolean | void,
): Promise<void> {
	const reader = body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	try {
		while (true) {
			if (signal.aborted) {
				await reader.cancel().catch(() => undefined);
				throw new DOMException('Aborted', 'AbortError');
			}
			const { done, value } = await reader.read();
			if (done) break;
			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split('\n');
			buffer = lines.pop() ?? '';
			let stop = false;
			for (const line of lines) {
				const trimmed = line.trim();
				if (!trimmed.startsWith('data:')) continue;
				const data = trimmed.slice(5).trim();
				if (!data) continue;
				let event: AiChatStreamEvent;
				try {
					event = JSON.parse(data) as AiChatStreamEvent;
				} catch {
					continue;
				}
				if (onEvent(event) === false) {
					stop = true;
					break;
				}
			}
			if (stop) {
				await reader.cancel().catch(() => undefined);
				return;
			}
		}
	} finally {
		reader.releaseLock();
	}
}

function newMessage(
	role: 'user' | 'assistant',
	content: string,
	actions?: string[],
	views?: AiChatViewLink[],
	projectAssignment?: AiProjectAssignmentPrompt,
	images?: AiChatMessage['images'],
): AiChatMessage {
	return {
		id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
		role,
		content,
		createdAt: new Date().toISOString(),
		...(images?.length ? { images } : {}),
		actions,
		views,
		projectAssignment,
	};
}

function formatAssistantText(text: string): string {
	return text.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function renderAssistantInline(text: string, keyPrefix = 'ai-md'): React.ReactNode {
	const parts: React.ReactNode[] = [];
	const re =
		/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`|(https?:\/\/[^\s)<]+)/g;
	let last = 0;
	let match: RegExpExecArray | null;
	let key = 0;
	while ((match = re.exec(text))) {
		if (match.index > last) parts.push(text.slice(last, match.index));
		const label = match[1];
		const mdHref = match[2];
		const bold = match[3] ?? match[4];
		const code = match[5];
		const bareHref = match[6];
		const href = mdHref || bareHref;
		if (href && /^https?:\/\//i.test(href)) {
			parts.push(
				<Box
					key={`${keyPrefix}-link-${key}`}
					component="a"
					href={href}
					target="_blank"
					rel="noopener noreferrer"
					sx={{
						color: 'var(--krona-accent)',
						textDecoration: 'underline',
						wordBreak: 'break-word',
					}}
				>
					{label || href.replace(/^https?:\/\//, '')}
				</Box>,
			);
		} else if (bold) {
			parts.push(
				<Box
					key={`${keyPrefix}-b-${key}`}
					component="strong"
					sx={{ fontWeight: 700 }}
				>
					{bold}
				</Box>,
			);
		} else if (code) {
			parts.push(
				<Box
					key={`${keyPrefix}-c-${key}`}
					component="code"
					sx={{
						fontFamily: 'var(--font-geist-mono)',
						fontSize: '0.92em',
						px: '0.25em',
					}}
				>
					{code}
				</Box>,
			);
		} else {
			parts.push(match[0]);
		}
		key += 1;
		last = match.index + match[0].length;
	}
	if (last < text.length) parts.push(text.slice(last));
	return parts.length === 1 ? parts[0] : parts;
}

function renderAssistantLine(line: string, lineKey: number): React.ReactNode {
	const heading = line.match(/^(#{1,6})\s+(.*)$/);
	if (heading) {
		return (
			<Box
				component="strong"
				sx={{ display: 'block', fontWeight: 700, mt: lineKey ? 0.35 : 0 }}
			>
				{renderAssistantInline(heading[2], `h-${lineKey}`)}
			</Box>
		);
	}
	const bullet = line.match(/^(\s*)[-*+]\s+(.*)$/);
	if (bullet) {
		return (
			<Box
				component="span"
				sx={{
					display: 'grid',
					gridTemplateColumns: '0.8em minmax(0, 1fr)',
					gap: 0.4,
					pl: bullet[1].length ? 1.5 : 0.25,
					my: 0.18,
				}}
			>
				<Box component="span">•</Box>
				<Box component="span">
					{renderAssistantInline(bullet[2], `li-${lineKey}`)}
				</Box>
			</Box>
		);
	}
	const numbered = line.match(/^(\s*)(\d+)\.\s+(.*)$/);
	if (numbered) {
		return (
			<Box
				component="span"
				sx={{
					display: 'grid',
					gridTemplateColumns: '1.4em minmax(0, 1fr)',
					gap: 0.4,
					pl: numbered[1].length ? 1.5 : 0.25,
					my: 0.18,
				}}
			>
				<Box component="span">{numbered[2]}.</Box>
				<Box component="span">
					{renderAssistantInline(numbered[3], `ol-${lineKey}`)}
				</Box>
			</Box>
		);
	}
	return (
		<Box component="span" sx={{ display: 'block' }}>
			{renderAssistantInline(line, `p-${lineKey}`)}
		</Box>
	);
}

function AssistantCodeBlock({
	code,
	language,
}: {
	code: string;
	language?: string;
}) {
	const [copied, setCopied] = React.useState(false);
	const resetTimerRef = React.useRef<number | null>(null);

	React.useEffect(
		() => () => {
			if (resetTimerRef.current !== null) {
				window.clearTimeout(resetTimerRef.current);
			}
		},
		[],
	);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(code);
			setCopied(true);
			if (resetTimerRef.current !== null) {
				window.clearTimeout(resetTimerRef.current);
			}
			resetTimerRef.current = window.setTimeout(() => {
				setCopied(false);
				resetTimerRef.current = null;
			}, 1600);
		} catch {
			/* ignore */
		}
	};

	return (
		<Box
			sx={{
				position: 'relative',
				my: 0.75,
				borderRadius: '8px',
				border: '1px solid var(--krona-surface-border)',
				backgroundColor: 'var(--krona-surface-soft)',
				overflow: 'hidden',
			}}
		>
			<Tooltip title={copied ? 'Copied' : 'Copy'} placement="top">
				<IconButton
					size="sm"
					aria-label={copied ? 'Copied' : 'Copy code'}
					onClick={() => void handleCopy()}
					sx={{
						position: 'absolute',
						top: 6,
						right: 6,
						zIndex: 1,
						'--IconButton-size': '28px',
						minWidth: 28,
						minHeight: 28,
						borderRadius: '8px',
						color: copied ? 'var(--krona-accent)' : 'var(--krona-text-muted)',
						bgcolor: 'color-mix(in srgb, var(--krona-surface-soft) 88%, transparent)',
						border: '1px solid var(--krona-surface-border)',
						'&:hover': {
							color: 'var(--krona-text)',
							bgcolor: 'var(--krona-overlay-hover)',
						},
					}}
				>
					{copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
				</IconButton>
			</Tooltip>
			<Box
				component="pre"
				aria-label={language ? `${language} code` : 'Code'}
				sx={{
					m: 0,
					p: 1.15,
					pr: 5,
					overflowX: 'auto',
					fontFamily: 'var(--font-geist-mono)',
					fontSize: '0.88em',
					lineHeight: 1.55,
					whiteSpace: 'pre',
				}}
			>
				{code}
			</Box>
		</Box>
	);
}

function renderAssistantContent(text: string): React.ReactNode {
	const cleaned = formatAssistantText(text);
	if (!cleaned) return cleaned;
	const lines = cleaned.split('\n');
	const blocks: React.ReactNode[] = [];

	for (let index = 0; index < lines.length; index += 1) {
		const fence = lines[index].match(/^```([\w+-]*)\s*$/);
		if (fence) {
			const fenceStart = index;
			const codeLines: string[] = [];
			while (index + 1 < lines.length && !/^```\s*$/.test(lines[index + 1])) {
				codeLines.push(lines[index + 1]);
				index += 1;
			}
			if (index + 1 < lines.length) index += 1;
			blocks.push(
				<AssistantCodeBlock
					key={`ai-code-${fenceStart}`}
					language={fence[1] || undefined}
					code={codeLines.join('\n')}
				/>,
			);
			continue;
		}

		if (!lines[index].trim()) {
			blocks.push(
				<Box
					key={`ai-gap-${index}`}
					component="span"
					aria-hidden="true"
					sx={{ display: 'block', height: '0.7em' }}
				/>,
			);
			continue;
		}

		blocks.push(
			<React.Fragment key={`ai-line-${index}`}>
				{renderAssistantLine(lines[index], index)}
			</React.Fragment>,
		);
	}

	return blocks;
}

function formatTokenCount(value: number | undefined): string {
	const tokens = Math.max(0, Math.round(Number(value) || 0));
	return tokens.toLocaleString();
}

/** Token allowances run into the millions, so keep them readable. */
function formatCompactTokens(value: number | undefined): string {
	const tokens = Math.max(0, Math.round(Number(value) || 0));
	if (tokens < 10_000) return tokens.toLocaleString();
	// Two fraction digits so early burn (e.g. 12.44M of 12.50M) is visible;
	// one digit keeps remaining stuck at "12.4M of 12.5M" for ~100k tokens.
	return new Intl.NumberFormat(undefined, {
		notation: 'compact',
		maximumFractionDigits: tokens >= 1_000_000 ? 2 : 1,
	}).format(tokens);
}

/** Remaining % with 0.1 precision so small usage does not round to a stuck 100%. */
function formatPercentRemaining(percentRemaining: number): string {
	const clamped = Math.max(0, Math.min(100, percentRemaining));
	const rounded = Math.round(clamped * 10) / 10;
	return `${rounded.toFixed(rounded % 1 === 0 ? 0 : 1)}%`;
}

export function AiChatProvider({ children }: { children: React.ReactNode }) {
	const runtimeActive = useAppRuntimeActive();
	const pathname = usePathname();
	const [open, setOpen] = React.useState(false);
	const [hasAccess, setHasAccess] = React.useState<boolean | null>(null);
	const [assistantName, setAssistantName] = React.useState(
		DEFAULT_AI_ASSISTANT_NAME,
	);
	const [commandListening, setCommandListening] = React.useState(false);
	const [composerSeed, setComposerSeed] = React.useState<string | null>(null);
	const panelWidthPctRef = React.useRef(AI_PANEL_WIDTH_DEFAULT_PCT);
	const contentShellRef = React.useRef<HTMLDivElement>(null);

	/* Upgrade / subscribe is a full-page flow — never leave the AI dock open behind it. */
	React.useEffect(() => {
		if (!runtimeActive) return;
		if (pathname === '/subscribe' || pathname.startsWith('/subscribe/')) {
			setOpen(false);
		}
	}, [pathname, runtimeActive]);

	const applyDesktopPanelWidth = React.useCallback((pct: number) => {
		const clamped = clampPanelWidthPct(pct, window.innerWidth);
		panelWidthPctRef.current = clamped;
		if (
			document.documentElement.dataset.aiChatOpen === 'true' &&
			isAiDesktopViewport()
		) {
			document.documentElement.style.setProperty(
				'--krona-ai-panel-width',
				`${clamped}%`,
			);
		}
	}, []);

	const persistPanelWidth = React.useCallback(() => {
		try {
			localStorage.setItem(
				AI_PANEL_WIDTH_STORAGE_KEY,
				String(panelWidthPctRef.current),
			);
		} catch {
			/* ignore */
		}
	}, []);

	const resetPanelWidth = React.useCallback(() => {
		applyDesktopPanelWidth(AI_PANEL_WIDTH_DEFAULT_PCT);
		persistPanelWidth();
	}, [applyDesktopPanelWidth, persistPanelWidth]);

	const composeWithReference = React.useCallback((text: string) => {
		const draft = buildNoteReferenceDraft(text);
		if (!draft) return;
		setComposerSeed(draft);
		setOpen(true);
	}, []);

	const clearComposerSeed = React.useCallback(() => {
		setComposerSeed(null);
	}, []);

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
		if (!runtimeActive) return;
		void refreshAccess();
	}, [refreshAccess, runtimeActive]);

	React.useEffect(() => {
		if (!runtimeActive) return;
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((event) => {
			if (event === 'SIGNED_OUT') {
				setOpen(false);
				setHasAccess(false);
				setCommandListening(false);
				setAssistantName(DEFAULT_AI_ASSISTANT_NAME);
				clearAllAiHistoryStorage();
				try {
					window.dispatchEvent(new Event(AI_SESSION_RESET_EVENT));
				} catch {
					/* ignore */
				}
				return;
			}
			if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
				void refreshAccess();
			}
		});
		return () => subscription.unsubscribe();
	}, [refreshAccess, runtimeActive]);

	React.useEffect(() => {
		if (!runtimeActive) return;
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
	}, [runtimeActive]);

	/* Layout effect: the panel measures `--krona-ai-panel-width` for its own
	   width, so it must be final before the first painted frame — otherwise the
	   slide-in (a % of that width) starts from the wrong offset and snaps. */
	React.useLayoutEffect(() => {
		if (!runtimeActive) {
			document.documentElement.style.setProperty('--krona-ai-panel-width', '0px');
			delete document.documentElement.dataset.aiChatOpen;
			return;
		}
		const root = document.documentElement;
		panelWidthPctRef.current = loadPanelWidthPct();
		const syncWidth = () => {
			if (!open) {
				root.style.setProperty('--krona-ai-panel-width', '0px');
				delete root.dataset.aiChatOpen;
				return;
			}
			// Mobile uses a full-screen overlay; keep the main chrome full width.
			root.style.setProperty(
				'--krona-ai-panel-width',
				isAiDesktopViewport() ? `${panelWidthPctRef.current}%` : '0px',
			);
			root.dataset.aiChatOpen = 'true';
		};
		syncWidth();
		window.addEventListener('resize', syncWidth);
		return () => {
			window.removeEventListener('resize', syncWidth);
			root.style.setProperty('--krona-ai-panel-width', '0px');
			root.style.removeProperty('--krona-ai-resize-transition');
			delete root.dataset.aiChatOpen;
			delete root.dataset.aiResizing;
		};
	}, [open, runtimeActive]);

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
			applyDesktopPanelWidth,
			persistPanelWidth,
			resetPanelWidth,
			composeWithReference,
			composerSeed,
			clearComposerSeed,
		}),
		[
			open,
			hasAccess,
			refreshAccess,
			assistantName,
			commandListening,
			applyDesktopPanelWidth,
			persistPanelWidth,
			resetPanelWidth,
			composeWithReference,
			composerSeed,
			clearComposerSeed,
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
						'var(--krona-ai-resize-transition, padding-right 0.36s cubic-bezier(0.22, 1, 0.36, 1))',
					minHeight: '100%',
					overflowX: 'clip',
				}}
			>
				{/* Inner shell = available chrome width after AI dock padding. */}
				<Box
					ref={contentShellRef}
					sx={{
						width: '100%',
						minHeight: '100%',
						boxSizing: 'border-box',
					}}
				>
					<KronaLayoutModeProvider
						contentRef={contentShellRef}
						aiDockOpen={open}
					>
						{children}
					</KronaLayoutModeProvider>
				</Box>
			</Box>
			{runtimeActive ? <AiChatSidebar /> : null}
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
		applyDesktopPanelWidth,
		persistPanelWidth,
		resetPanelWidth,
		composerSeed,
		clearComposerSeed,
	} = useAiChat();
	/**
	 * Opening mounts the whole panel tree; painting that first frame offscreen
	 * and only then starting the transform keeps the slide-in on the compositor
	 * instead of dropping frames while React renders.
	 */
	const [entered, setEntered] = React.useState(false);
	React.useEffect(() => {
		if (!open) {
			setEntered(false);
			return;
		}
		if (
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches
		) {
			setEntered(true);
			return;
		}
		const frame = requestAnimationFrame(() => setEntered(true));
		return () => cancelAnimationFrame(frame);
	}, [open]);
	const [messages, setMessages] = React.useState<AiChatMessage[]>([]);
	const [conversations, setConversations] = React.useState<AiChatConversation[]>(
		[],
	);
	const [activeConversationId, setActiveConversationId] = React.useState<
		string | null
	>(null);
	const [historyOpen, setHistoryOpen] = React.useState(false);
	const [input, setInput] = React.useState('');
	const inputRef = React.useRef(input);
	inputRef.current = input;
	const composerTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);
	const chatAbortRef = React.useRef<AbortController | null>(null);
	const sendingRef = React.useRef(false);
	const messagesRef = React.useRef(messages);
	messagesRef.current = messages;
	const activeConversationIdRef = React.useRef(activeConversationId);
	activeConversationIdRef.current = activeConversationId;
	const [sending, setSending] = React.useState(false);
	const [thinkingSeconds, setThinkingSeconds] = React.useState(0);
	const [listening, setListening] = React.useState(false);
	/** ChatGPT-style full-screen voice conversation (allowlisted only). */
	const [talkMode, setTalkMode] = React.useState(false);
	const [assistantSpeaking, setAssistantSpeaking] = React.useState(false);
	const [prefsOpen, setPrefsOpen] = React.useState(false);
	const [preferences, setPreferences] = React.useState('');
	const [tone, setTone] = React.useState<'concise' | 'detailed'>('concise');
	const [voiceEnabled, setVoiceEnabled] = React.useState(true);
	const [voiceId, setVoiceId] = React.useState(DEFAULT_OPENAI_TTS_VOICE);
	const [voiceSupported, setVoiceSupported] = React.useState(true);
	const [usage, setUsage] = React.useState<AiUsageMeter | null>(null);
	const [attachedFolders, setAttachedFolders] = React.useState<
		Array<{ id: string; name: string }>
	>([]);
	const [attachedLocalFolders, setAttachedLocalFolders] = React.useState<
		AiLocalFolderAttachment[]
	>([]);
	const [attachedMedia, setAttachedMedia] = React.useState<AiMediaAttachment[]>(
		[],
	);
	const [localAttachBusy, setLocalAttachBusy] = React.useState(false);
	const localFolderInputRef = React.useRef<HTMLInputElement>(null);
	const fileInputRef = React.useRef<HTMLInputElement>(null);
	const [projectOptions, setProjectOptions] = React.useState<
		Array<{ id: string; name: string }>
	>([]);
	const [projectsLoading, setProjectsLoading] = React.useState(false);
	const [folderDragOver, setFolderDragOver] = React.useState(false);
	const folderDragDepthRef = React.useRef(0);
	const [userId, setUserId] = React.useState<string | null>(null);
	const userIdRef = React.useRef(userId);
	userIdRef.current = userId;
	const [userEmail, setUserEmail] = React.useState<string | null>(null);
	const [firstName, setFirstName] = React.useState('');
	const [error, setError] = React.useState<string | null>(null);
	const listRef = React.useRef<HTMLDivElement>(null);
	const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
	const voiceBaseRef = React.useRef('');
	const voiceFinalRef = React.useRef('');
	const voiceInterimRef = React.useRef('');
	const sendAfterVoiceRef = React.useRef(false);
	/**
	 * Per-capture mode: mic toolbar is always dictation; talk-mode / wake uses `talk`.
	 */
	const listenModeRef = React.useRef<'dictation' | 'talk'>('dictation');
	/** When true, the next assistant reply is spoken aloud (talk mode / wake turn). */
	const speakNextReplyRef = React.useRef(false);
	/** Keep a hands-free Talk-mode conversation open after waveform entry. */
	const voiceSessionUntilRef = React.useRef(0);
	const voiceSessionTimerRef = React.useRef<number | null>(null);
	const silenceTimerRef = React.useRef<number | null>(null);
	const capturingRef = React.useRef(false);
	const sendMessageRef = React.useRef<
		(raw?: string, displayText?: string) => Promise<void>
	>(async () => undefined);
	const startListeningRef = React.useRef<
		(opts?: { mode?: 'dictation' | 'talk' }) => Promise<void>
	>(async () => undefined);
	/** True while the assistant spoken reply is playing. */
	const speakingRef = React.useRef(false);
	/** Grace window (ms timestamp) before a mic activation is allowed to interrupt speech. */
	const interruptArmAtRef = React.useRef(0);

	/** Dictation can wait longer; Talk mode commits quickly after you pause. */
	const DICTATION_SILENCE_MS = 1400;
	const TALK_SILENCE_MS = 700;
	const VOICE_SESSION_MS = 3 * 60 * 1000;
	const voiceCommandsAllowed = canUseAiVoiceCommands(userEmail);

	const clearSilenceTimer = React.useCallback(() => {
		if (silenceTimerRef.current) {
			window.clearTimeout(silenceTimerRef.current);
			silenceTimerRef.current = null;
		}
	}, []);

	const clearVoiceSessionTimer = React.useCallback(() => {
		if (voiceSessionTimerRef.current) {
			window.clearTimeout(voiceSessionTimerRef.current);
			voiceSessionTimerRef.current = null;
		}
	}, []);

	const isVoiceSessionActive = React.useCallback(() => {
		return Date.now() < voiceSessionUntilRef.current;
	}, []);

	const endVoiceSession = React.useCallback(() => {
		voiceSessionUntilRef.current = 0;
		clearVoiceSessionTimer();
		clearSilenceTimer();
		capturingRef.current = false;
		setTalkMode(false);
		setAssistantSpeaking(false);
	}, [clearSilenceTimer, clearVoiceSessionTimer]);

	const beginVoiceSession = React.useCallback(() => {
		voiceSessionUntilRef.current = Date.now() + VOICE_SESSION_MS;
		clearVoiceSessionTimer();
		voiceSessionTimerRef.current = window.setTimeout(() => {
			voiceSessionTimerRef.current = null;
			voiceSessionUntilRef.current = 0;
			capturingRef.current = false;
			clearSilenceTimer();
			const recognition = recognitionRef.current;
			recognitionRef.current = null;
			try {
				recognition?.abort();
			} catch {
				/* ignore */
			}
			setListening(false);
			setCommandListening(false);
			setTalkMode(false);
			setAssistantSpeaking(false);
			showKronaToast('Voice conversation ended.', { duration: 2500 });
		}, VOICE_SESSION_MS);
		setCommandListening(true);
		setTalkMode(true);
	}, [
		VOICE_SESSION_MS,
		clearSilenceTimer,
		clearVoiceSessionTimer,
		setCommandListening,
	]);

	const archiveCurrentConversation = React.useCallback(() => {
		const msgs = messagesRef.current;
		const uid = userIdRef.current;
		if (!uid || msgs.length === 0) {
			if (uid) clearActiveConversation(uid);
			return;
		}
		const id = activeConversationIdRef.current ?? newAiConversationId();
		const conversation: AiChatConversation = {
			id,
			createdAt: msgs[0]?.createdAt ?? new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			title: conversationTitle(msgs),
			messages: msgs,
		};
		const next = upsertConversation(uid, conversation);
		setConversations(next);
		setActiveConversationId(id);
		clearActiveConversation(uid);
		void persistConversationRemote(uid, conversation);
	}, []);

	const resetComposerState = React.useCallback(() => {
		setInput('');
		setAttachedFolders([]);
		setAttachedLocalFolders([]);
		setAttachedMedia([]);
		setError(null);
	}, []);

	const openConversationFromHistory = React.useCallback(
		(conversation: AiChatConversation) => {
			if (
				messagesRef.current.length > 0 &&
				activeConversationIdRef.current !== conversation.id
			) {
				archiveCurrentConversation();
			}
			setMessages(conversation.messages);
			setActiveConversationId(conversation.id);
			resetComposerState();
			setTalkMode(false);
			setHistoryOpen(false);
			setPrefsOpen(false);
			setSending(false);
		},
		[archiveCurrentConversation, resetComposerState],
	);

	const removeConversationFromHistory = React.useCallback(
		(conversationId: string) => {
			const uid = userIdRef.current;
			if (!uid) return;
			const next = deleteConversation(uid, conversationId);
			setConversations(next);
			void deleteConversationRemote(uid, conversationId);
			if (activeConversationIdRef.current === conversationId) {
				setMessages([]);
				setActiveConversationId(null);
				clearActiveConversation(uid);
			}
		},
		[],
	);

	React.useEffect(() => {
		if (open) return;
		chatAbortRef.current?.abort();
		chatAbortRef.current = null;
		void stopAssistantSpeech({ settle: false });
		speakingRef.current = false;
		speakNextReplyRef.current = false;
		sendAfterVoiceRef.current = false;
		endVoiceSession();
		const recognition = recognitionRef.current;
		recognitionRef.current = null;
		try {
			recognition?.abort();
		} catch {
			/* ignore */
		}
		setListening(false);
		setCommandListening(false);
		sendingRef.current = false;
		setSending(false);
		archiveCurrentConversation();
		setMessages([]);
		setActiveConversationId(null);
		resetComposerState();
		setTalkMode(false);
		setPrefsOpen(false);
		setHistoryOpen(false);
	}, [
		open,
		setCommandListening,
		endVoiceSession,
		archiveCurrentConversation,
		resetComposerState,
	]);

	React.useEffect(() => {
		const supported = Boolean(getSpeechRecognitionCtor());
		setVoiceSupported(supported);
	}, []);

	React.useEffect(() => {
		if (!userId) {
			setConversations([]);
			return;
		}
		let cancelled = false;
		const leftover = loadActiveConversation(userId);
		if (leftover?.messages.length) {
			upsertConversation(userId, leftover);
			clearActiveConversation(userId);
			void persistConversationRemote(userId, leftover);
		}
		/* Paint local cache immediately — don't wait on the network. */
		setConversations(loadConversations(userId));
		void hydrateConversationsFromCloud(userId).then(() => {
			/* Re-read after hydrate returns — concurrent archive/delete/send may
			 * have updated localStorage between merge completion and this tick. */
			if (!cancelled) setConversations(loadConversations(userId));
		});
		return () => {
			cancelled = true;
		};
	}, [userId]);

	/* Retry / refresh cloud history whenever the panel opens. The userId-only
	 * effect above does not re-run after a failed first fetch, so an empty
	 * local cache would otherwise stay blank for the rest of the session. */
	React.useEffect(() => {
		if (!open || !userId) return;
		let cancelled = false;
		void hydrateConversationsFromCloud(userId).then(() => {
			if (!cancelled) setConversations(loadConversations(userId));
		});
		return () => {
			cancelled = true;
		};
	}, [open, userId]);

	React.useEffect(() => {
		const onReset = () => {
			chatAbortRef.current?.abort();
			chatAbortRef.current = null;
			setMessages([]);
			setActiveConversationId(null);
			setConversations([]);
			setUserId(null);
			setUserEmail(null);
			setAttachedFolders([]);
			setAttachedLocalFolders([]);
			setAttachedMedia([]);
			setTalkMode(false);
			setInput('');
			setPrefsOpen(false);
			setHistoryOpen(false);
		};
		window.addEventListener(AI_SESSION_RESET_EVENT, onReset);
		return () => window.removeEventListener(AI_SESSION_RESET_EVENT, onReset);
	}, []);

	React.useEffect(() => {
		if (!open || !composerSeed) return;
		const draft = composerSeed;
		clearComposerSeed();
		setTalkMode(false);
		setInput(draft);
		const focusId = window.setTimeout(() => {
			const el = composerTextareaRef.current;
			if (!el) return;
			el.focus();
			const end = el.value.length;
			try {
				el.setSelectionRange(end, end);
			} catch {
				/* ignore */
			}
		}, 80);
		return () => window.clearTimeout(focusId);
	}, [open, composerSeed, clearComposerSeed]);

	React.useEffect(() => {
		if (!open || !userId) return;
		if (messages.length === 0) {
			clearActiveConversation(userId);
			return;
		}
		const id = activeConversationId ?? newAiConversationId();
		if (!activeConversationId) setActiveConversationId(id);
		const conversation: AiChatConversation = {
			id,
			createdAt: messages[0]?.createdAt ?? new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			title: conversationTitle(messages),
			messages,
		};
		saveActiveConversation(userId, conversation);
		const timer = window.setTimeout(() => {
			const next = upsertConversation(userId, conversation);
			setConversations(next);
			void persistConversationRemote(userId, conversation);
		}, 900);
		return () => window.clearTimeout(timer);
	}, [messages, open, userId, activeConversationId]);

	React.useEffect(() => {
		if (!open) {
			setCommandListening(false);
			return;
		}
		void refreshAccess();
		void (async () => {
			try {
				const usageRes = await fetch('/api/ai/usage');
				if (usageRes.ok) {
					const usageJson = (await usageRes.json()) as {
						usage?: AiUsageMeter;
					};
					if (usageJson.usage) setUsage(usageJson.usage);
				}
			} catch {
				/* ignore */
			}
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
			setVoiceEnabled(canUseAiVoiceCommands(user.email));
			setVoiceId(resolveOpenAiTtsVoice(ai.voiceId));
			// Clear legacy wake-word flags — Talk mode is ChatGPT-style in AI only.
			if (
				canUseAiVoiceCommands(user.email) &&
				(ai.wakeWordEnabled || ai.voiceEnabled)
			) {
				void saveUserAppSettings(
					user.id,
					{
						ai: {
							...ai,
							voiceEnabled: false,
							wakeWordEnabled: false,
						},
					},
					user.email,
				);
			}
		})();
	}, [open, refreshAccess, setAssistantName, setCommandListening]);

	React.useEffect(() => {
		if (!listRef.current) return;
		listRef.current.scrollTop = listRef.current.scrollHeight;
	}, [messages, sending, open]);

	React.useEffect(() => {
		if (!sending) {
			setThinkingSeconds(0);
			return;
		}
		const startedAt = Date.now();
		setThinkingSeconds(0);
		const tick = () => {
			setThinkingSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
		};
		tick();
		const id = window.setInterval(tick, 250);
		return () => window.clearInterval(id);
	}, [sending]);

	React.useEffect(() => {
		const onTtsFail = (event: Event) => {
			const reason =
				(event as CustomEvent<{ reason?: string }>).detail?.reason ?? '';
			const msg =
				reason === 'http-503'
					? 'AI voice is not configured on the server.'
					: reason === 'http-403'
						? 'Voice replies are not available on this account yet.'
						: 'AI voice failed — using browser voice for now.';
			showKronaToast(msg, { duration: 6000 });
		};
		window.addEventListener(ASSISTANT_TTS_FAILED_EVENT, onTtsFail);
		return () =>
			window.removeEventListener(ASSISTANT_TTS_FAILED_EVENT, onTtsFail);
	}, []);

	const openView = React.useCallback(
		(view: AiChatViewLink) => {
			try {
				if (view.projectId) {
					sessionStorage.setItem(
						'krona:projects-focus',
						JSON.stringify({
							projectId: view.projectId,
							taskId: view.taskId ?? null,
						}),
					);
				}
				if (view.reminderId) {
					sessionStorage.setItem(
						'krona:reminders-focus',
						JSON.stringify({ reminderId: view.reminderId }),
					);
				}
				if (view.challengeId) {
					sessionStorage.setItem(
						'krona:challenges-focus',
						JSON.stringify({ challengeId: view.challengeId }),
					);
				}
			} catch {
				/* ignore */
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
				voiceId: resolveOpenAiTtsVoice(patch.voiceId ?? voiceId),
			};
			setPreferences(next.preferences ?? '');
			setTone(next.tone ?? 'concise');
			setVoiceEnabled(next.voiceEnabled !== false);
			setVoiceId(next.voiceId);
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
			voiceId,
			assistantName,
			setAssistantName,
		],
	);

	const loadProjectFolders = React.useCallback(async () => {
		setProjectsLoading(true);
		try {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				setProjectOptions([]);
				return;
			}
			const { data } = await supabase
				.from('projects')
				.select('id, name')
				.eq('user_id', user.id)
				.order('updated_at', { ascending: false })
				.limit(40);
			setProjectOptions(
				(data ?? []).map((row) => ({
					id: row.id,
					name: row.name?.trim() || 'Untitled project',
				})),
			);
		} catch {
			setProjectOptions([]);
		} finally {
			setProjectsLoading(false);
		}
	}, []);

	const toggleAttachedFolder = React.useCallback(
		(folder: { id: string; name: string }) => {
			setAttachedFolders((prev) => {
				if (prev.some((f) => f.id === folder.id)) {
					return prev.filter((f) => f.id !== folder.id);
				}
				if (prev.length >= MAX_ATTACHED_PROJECTS) {
					showKronaToast(
						`You can attach up to ${MAX_ATTACHED_PROJECTS} Krona folders.`,
					);
					return prev;
				}
				return [...prev, folder];
			});
		},
		[],
	);

	const attachLocalFolderPayload = React.useCallback(
		async (
			payload: {
				folderName: string;
				files: AiLocalFolderAttachment['files'];
			} | null,
		) => {
			if (!payload?.files.length) {
				showKronaToast(
					'No readable text files found in that folder (or files were too large).',
				);
				return;
			}
			setAttachedLocalFolders((prev) => {
				if (prev.length >= MAX_LOCAL_ATTACHMENTS) {
					showKronaToast(
						`You can attach up to ${MAX_LOCAL_ATTACHMENTS} folders from your computer.`,
					);
					return prev;
				}
				const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
				showKronaToast(
					`Attached “${payload.folderName}” (${payload.files.length} file${payload.files.length === 1 ? '' : 's'}).`,
				);
				return [
					...prev,
					{
						id,
						name: payload.folderName,
						files: payload.files,
					},
				];
			});
		},
		[],
	);

	const attachMediaFiles = React.useCallback(
		async (files: FileList | File[]) => {
			const available = MAX_MEDIA_ATTACHMENTS - attachedMedia.length;
			if (available <= 0) {
				showKronaToast(`You can attach up to ${MAX_MEDIA_ATTACHMENTS} images.`);
				return;
			}
			setLocalAttachBusy(true);
			try {
				const prepared = await prepareMediaFiles(files, available);
				if (!prepared.length) {
					showKronaToast('Choose an image file.');
					return;
				}
				setAttachedMedia((prev) =>
					[...prev, ...prepared].slice(0, MAX_MEDIA_ATTACHMENTS),
				);
				showKronaToast(
					`Attached ${prepared.length} image${prepared.length === 1 ? '' : 's'} for reference.`,
				);
			} catch (error) {
				showKronaToast(
					error instanceof Error
						? error.message
						: 'Could not read that media file.',
				);
			} finally {
				setLocalAttachBusy(false);
			}
		},
		[attachedMedia.length],
	);

	const handleFolderDragEnter = React.useCallback(
		(event: React.DragEvent) => {
			if (
				hasAccess === false ||
				!dataTransferHasAiAttachPayload(event.dataTransfer)
			)
				return;
			event.preventDefault();
			event.stopPropagation();
			folderDragDepthRef.current += 1;
			setFolderDragOver(true);
		},
		[hasAccess],
	);

	const handleFolderDragLeave = React.useCallback((event: React.DragEvent) => {
		if (!dataTransferHasAiAttachPayload(event.dataTransfer)) return;
		event.preventDefault();
		event.stopPropagation();
		folderDragDepthRef.current = Math.max(0, folderDragDepthRef.current - 1);
		if (folderDragDepthRef.current === 0) setFolderDragOver(false);
	}, []);

	const handleFolderDragOver = React.useCallback(
		(event: React.DragEvent) => {
			if (
				hasAccess === false ||
				!dataTransferHasAiAttachPayload(event.dataTransfer)
			)
				return;
			event.preventDefault();
			event.stopPropagation();
			event.dataTransfer.dropEffect = 'copy';
		},
		[hasAccess],
	);

	const handleFolderDrop = React.useCallback(
		async (event: React.DragEvent) => {
			event.preventDefault();
			event.stopPropagation();
			folderDragDepthRef.current = 0;
			setFolderDragOver(false);
			if (hasAccess === false) return;

			const project = parseKronaProjectDragData(event.dataTransfer);
			if (project?.id) {
				setAttachedFolders((prev) => {
					if (prev.some((f) => f.id === project.id)) {
						showKronaToast(`“${project.name}” is already attached.`);
						return prev;
					}
					if (prev.length >= MAX_ATTACHED_PROJECTS) {
						showKronaToast(
							`You can attach up to ${MAX_ATTACHED_PROJECTS} Krona folders.`,
						);
						return prev;
					}
					showKronaToast(`Attached “${project.name}” for reference.`);
					return [...prev, project];
				});
				return;
			}

			if (!dataTransferHasFiles(event.dataTransfer)) return;
			if (fileListHasMedia(event.dataTransfer.files)) {
				await attachMediaFiles(event.dataTransfer.files);
			}
			setLocalAttachBusy(true);
			try {
				const payload = await collectLocalFilesFromDataTransfer(
					event.dataTransfer,
				);
				if (payload) await attachLocalFolderPayload(payload);
			} catch {
				showKronaToast('Could not read that folder.');
			} finally {
				setLocalAttachBusy(false);
			}
		},
		[attachLocalFolderPayload, attachMediaFiles, hasAccess],
	);

	const handleLocalFolderInputChange = React.useCallback(
		async (event: React.ChangeEvent<HTMLInputElement>) => {
			const list = event.target.files;
			event.target.value = '';
			if (!list?.length) return;
			setLocalAttachBusy(true);
			try {
				const payload = await collectLocalFilesFromFileList(list);
				await attachLocalFolderPayload(payload);
			} catch {
				showKronaToast('Could not read that folder.');
			} finally {
				setLocalAttachBusy(false);
			}
		},
		[attachLocalFolderPayload],
	);

	const handleFileInputChange = React.useCallback(
		async (event: React.ChangeEvent<HTMLInputElement>) => {
			const list = event.target.files;
			event.target.value = '';
			if (!list?.length) return;

			const files = Array.from(list);
			const images = files.filter((file) => file.type.startsWith('image/'));
			const documents = files.filter((file) => !file.type.startsWith('image/'));
			if (images.length) await attachMediaFiles(images);
			if (documents.length) {
				setLocalAttachBusy(true);
				try {
					const payload = await collectLocalFilesFromFileList(documents);
					await attachLocalFolderPayload(payload);
				} catch {
					showKronaToast('Could not read those files.');
				} finally {
					setLocalAttachBusy(false);
				}
			}
		},
		[attachLocalFolderPayload, attachMediaFiles],
	);

	const stopListening = React.useCallback(
		(opts?: { abort?: boolean; releaseWake?: boolean }) => {
			clearSilenceTimer();
			capturingRef.current = false;
			const recognition = recognitionRef.current;
			recognitionRef.current = null;
			try {
				if (opts?.abort) recognition?.abort();
				else recognition?.stop();
			} catch {
				/* ignore */
			}
			setListening(false);
			const releaseWake = opts?.releaseWake === true || !isVoiceSessionActive();
			if (releaseWake) setCommandListening(false);
		},
		[clearSilenceTimer, isVoiceSessionActive, setCommandListening],
	);

	const requestMicrophoneAccess =
		React.useCallback(async (): Promise<boolean> => {
			if (typeof window === 'undefined') return false;
			const result = await requestMicAccess();
			if (result.ok) {
				setError(null);
				return true;
			}
			if (result.reason === 'denied') {
				showKronaToast(
					'This site is blocked from the mic. Click the lock icon next to the URL → Microphone → Allow, then reload.',
					{ duration: 8000 },
				);
			}
			setError(result.message);
			return false;
		}, []);

	const commitVoiceUtterance = React.useCallback(() => {
		clearSilenceTimer();
		const spoken = voiceFinalRef.current.trim();
		const full = [voiceBaseRef.current, spoken]
			.filter(Boolean)
			.join(' ')
			.trim();
		const dictationOnly = listenModeRef.current === 'dictation';

		if (!spoken) {
			// Still in conversation — keep listening for the next thing they say.
			if (!dictationOnly && isVoiceSessionActive() && capturingRef.current) {
				return;
			}
			capturingRef.current = false;
			setListening(false);
			if (dictationOnly || !isVoiceSessionActive()) {
				setCommandListening(false);
			}
			return;
		}

		// Dictation: fill the composer only — user sends manually.
		if (dictationOnly) {
			sendAfterVoiceRef.current = false;
			capturingRef.current = false;
			const recognition = recognitionRef.current;
			recognitionRef.current = null;
			try {
				recognition?.stop();
			} catch {
				/* ignore */
			}
			setListening(false);
			setCommandListening(false);
			setInput(full);
			return;
		}

		// Keep sendAfterVoiceRef true across recognition.stop() → onend so the
		// onend handler does not treat this as a mid-capture glitch and restart.
		// sendMessage clears the flag when the turn is accepted (or rejected).
		sendAfterVoiceRef.current = true;
		capturingRef.current = false;
		const recognition = recognitionRef.current;
		recognitionRef.current = null;
		try {
			recognition?.stop();
		} catch {
			/* ignore */
		}
		setListening(false);
		setInput(full);
		speakNextReplyRef.current = true;
		void sendMessageRef.current(full);
	}, [clearSilenceTimer, isVoiceSessionActive, setCommandListening]);

	const armSilenceCommit = React.useCallback(() => {
		clearSilenceTimer();
		const silenceMs =
			listenModeRef.current === 'talk' ? TALK_SILENCE_MS : DICTATION_SILENCE_MS;
		silenceTimerRef.current = window.setTimeout(() => {
			silenceTimerRef.current = null;
			commitVoiceUtterance();
		}, silenceMs);
	}, [TALK_SILENCE_MS, DICTATION_SILENCE_MS, clearSilenceTimer, commitVoiceUtterance]);

	const startListening = React.useCallback(async (opts?: {
		mode?: 'dictation' | 'talk';
	}) => {
		// Give Lauren a short grace window before a mic activation can cut her off.
		if (speakingRef.current && Date.now() < interruptArmAtRef.current) {
			return;
		}

		const mode = opts?.mode ?? 'dictation';
		listenModeRef.current = mode;
		const dictationOnly = mode === 'dictation';
		const SpeechRecognitionCtor = getSpeechRecognitionCtor();
		if (!SpeechRecognitionCtor) {
			setVoiceSupported(false);
			setError(
				dictationOnly
					? 'Voice typing needs Chrome, Edge, or Safari.'
					: 'Voice conversation needs Chrome, Edge, or Safari.',
			);
			return;
		}

		// Never listen over Lauren — echo was cutting her off mid-sentence.
		// A manual mic tap past the arm delay above interrupts her here.
		void stopAssistantSpeech({ settle: false });
		speakingRef.current = false;
		unlockAssistantAudio();
		clearSilenceTimer();
		// Soft-stop previous capture without ending a hands-free session.
		const prev = recognitionRef.current;
		recognitionRef.current = null;
		try {
			prev?.abort();
		} catch {
			/* ignore */
		}
		setListening(false);
		setError(null);

		if (!dictationOnly) setCommandListening(true);
		await new Promise<void>((resolve) => {
			window.setTimeout(resolve, dictationOnly ? 160 : 60);
		});

		const allowed = await requestMicrophoneAccess();
		if (!allowed) {
			if (!dictationOnly) {
				endVoiceSession();
			}
			if (dictationOnly || !isVoiceSessionActive()) {
				setCommandListening(false);
			}
			return;
		}

		voiceFinalRef.current = '';
		voiceInterimRef.current = '';
		if (dictationOnly) {
			// Keep typed composer text; spoken words append after it.
			voiceBaseRef.current = inputRef.current.trim();
			setInput(voiceBaseRef.current);
		} else {
			voiceBaseRef.current = '';
			setInput('');
		}
		sendAfterVoiceRef.current = false;
		capturingRef.current = true;
		interruptArmAtRef.current = 0;

		const startRecognition = () => {
			if (!capturingRef.current) return;
			const recognition = new SpeechRecognitionCtor();
			recognition.continuous = true;
			recognition.interimResults = true;
			recognition.lang =
				typeof navigator !== 'undefined' &&
				navigator.language?.toLowerCase().startsWith('en')
					? navigator.language
					: 'en-US';

			recognition.onresult = (event) => {
				if (!capturingRef.current) return;
				// Lauren is talking — ignore mic input from her own audio.
				if (speakingRef.current) return;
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
					voiceFinalRef.current =
						`${voiceFinalRef.current} ${finalChunk}`.trim();
				}
				voiceInterimRef.current = interim;
				const composed = [voiceBaseRef.current, voiceFinalRef.current, interim]
					.filter(Boolean)
					.join(' ')
					.trim();
				setInput(composed);
				if (finalChunk || interim) armSilenceCommit();
			};

			recognition.onerror = (event) => {
				const code = event?.error ?? '';
				if (code === 'not-allowed' || code === 'service-not-allowed') {
					setError(
						'Microphone is blocked for this site. Click the lock icon in the address bar → Microphone → Allow, then reload.',
					);
					showKronaToast(
						'Mic blocked in browser site settings — set Microphone to Allow, then reload.',
						{ duration: 8000 },
					);
					capturingRef.current = false;
					clearSilenceTimer();
					setListening(false);
					if (!isVoiceSessionActive()) setCommandListening(false);
					recognitionRef.current = null;
					return;
				}
				if (code === 'aborted') return;
				if (capturingRef.current && isVoiceSessionActive()) {
					recognitionRef.current = null;
					window.setTimeout(() => {
						if (capturingRef.current) startRecognition();
					}, 280);
					return;
				}
				if (code && code !== 'no-speech') {
					setError('Could not capture voice. Try again.');
				}
				recognitionRef.current = null;
				setListening(false);
				if (!isVoiceSessionActive()) setCommandListening(false);
			};

			recognition.onend = () => {
				if (recognitionRef.current === recognition) {
					recognitionRef.current = null;
				}
				if (capturingRef.current && !sendAfterVoiceRef.current) {
					window.setTimeout(() => {
						if (capturingRef.current && !recognitionRef.current) {
							startRecognition();
						}
					}, 180);
					return;
				}
				setListening(false);
			};

			recognitionRef.current = recognition;
			try {
				recognition.start();
				setListening(true);
			} catch {
				recognitionRef.current = null;
				if (capturingRef.current) {
					window.setTimeout(() => {
						if (capturingRef.current) startRecognition();
					}, 400);
				}
			}
		};

		startRecognition();
	}, [
		armSilenceCommit,
		clearSilenceTimer,
		endVoiceSession,
		isVoiceSessionActive,
		requestMicrophoneAccess,
		setCommandListening,
	]);

	startListeningRef.current = startListening;

	const resumeAfterSpeech = React.useCallback(() => {
		speakingRef.current = false;
		if (!open) {
			setCommandListening(false);
			return;
		}
		// Dictation never enters hands-free voice chat.
		if (listenModeRef.current === 'dictation') {
			setCommandListening(false);
			setAssistantSpeaking(false);
			speakingRef.current = false;
			return;
		}
		// User already interrupted / mic is live.
		if (capturingRef.current) return;
		if (isVoiceSessionActive()) {
			beginVoiceSession(); // refresh the 3-minute window
			window.setTimeout(() => {
				if (!open || !isVoiceSessionActive()) return;
				if (capturingRef.current) return;
				// A newer Lauren reply started — don't steal the mic yet.
				if (speakingRef.current) return;
				void startListeningRef.current({ mode: 'talk' });
			}, 350);
			return;
		}
		setCommandListening(false);
		setTalkMode(false);
		setAssistantSpeaking(false);
	}, [beginVoiceSession, isVoiceSessionActive, open, setCommandListening]);

	const applyClientEffects = React.useCallback(
		(effects?: AiClientEffect[]) => {
			if (!effects?.length) return;
			for (const effect of effects) {
				if (effect.type === 'theme') {
					if (effect.mode === 'toggle') toggleKronaTheme();
					else applyKronaTheme(effect.mode);
				} else if (effect.type === 'navigate' && effect.href) {
					router.push(effect.href);
				}
			}
		},
		[router],
	);

	const stopGenerating = React.useCallback(() => {
		chatAbortRef.current?.abort();
		chatAbortRef.current = null;
		void stopAssistantSpeech({ settle: false });
		speakingRef.current = false;
		setAssistantSpeaking(false);
	}, []);

	const sendMessage = React.useCallback(
		async (raw?: string, displayText?: string) => {
			const typedText = (raw ?? input).trim();
			const hasAttachments =
				attachedFolders.length > 0 ||
				attachedLocalFolders.length > 0 ||
				attachedMedia.length > 0;
			const text =
				typedText ||
				(hasAttachments ? DEFAULT_ATTACH_PROMPT : '');
			if (!text || sendingRef.current) {
				sendAfterVoiceRef.current = false;
				return;
			}
			if (hasAccess === false) {
				sendAfterVoiceRef.current = false;
				router.push('/subscribe?feature=ai');
				return;
			}
			if (usage?.limitReached) {
				sendAfterVoiceRef.current = false;
				setError(
					'Your monthly AI allowance is empty. It resets at the start of next month.',
				);
				return;
			}
			// Speak aloud for Talk mode / wake turns (allowlisted).
			const shouldSpeakReply =
				voiceCommandsAllowed &&
				(speakNextReplyRef.current || isVoiceSessionActive() || talkMode);
			speakNextReplyRef.current = false;
			void stopAssistantSpeech({ settle: false });
			speakingRef.current = false;
			unlockAssistantAudio();
			setError(null);
			setInput('');
			// Clear after the send is accepted. Defer one macrotask so a
			// recognition.onend queued by stop() above (or in commitVoiceUtterance)
			// still sees sendAfterVoiceRef=true and skips restart.
			window.setTimeout(() => {
				sendAfterVoiceRef.current = false;
			}, 0);
			stopListening({
				abort: true,
				releaseWake: !isVoiceSessionActive(),
			});
			const sentImages =
				attachedMedia.length > 0
					? attachedMedia.map((media) => ({
							name: media.name,
							src: media.previewUrl,
						}))
					: undefined;
			const userMessage = newMessage(
				'user',
				displayText?.trim() || text,
				undefined,
				undefined,
				undefined,
				sentImages,
			);
			const history = [...messages, userMessage];
			setMessages(history);
			if (sentImages?.length) setAttachedMedia([]);
			chatAbortRef.current?.abort();
			const abortController = new AbortController();
			chatAbortRef.current = abortController;
			sendingRef.current = true;
			const assistantMessage = newMessage('assistant', '');
			const assistantId = assistantMessage.id;
			setMessages([...history, assistantMessage]);
			setSending(true);
			let paintRaf = 0;
			try {
				const res = await fetch('/api/ai/chat', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					signal: abortController.signal,
					body: JSON.stringify({
						messages: history.map((m, index) => ({
							role: m.role,
							content:
								index === history.length - 1 && m.role === 'user'
									? text
									: m.content,
						})),
						preferences,
						...(shouldSpeakReply && talkMode ? { voiceMode: true } : {}),
						context: {
							localDate: new Date().toLocaleDateString('en-CA'),
							...(attachedFolders.length > 0
								? {
										projectIds: attachedFolders.map((f) => f.id),
									}
								: {}),
							...(attachedLocalFolders.length > 0
								? {
										localFolders: attachedLocalFolders.map((folder) => ({
											name: folder.name,
											files: folder.files,
										})),
									}
								: {}),
							...(attachedMedia.length > 0
								? {
										media: attachedMedia.map((media) => ({
											name: media.name,
											kind: media.kind,
											images: media.images,
										})),
									}
								: {}),
						},
					}),
				});
				if (!res.ok && !(isAiChatSseResponse(res) && res.body)) {
					const json = await readAiChatHttpError(res);
					if (json.usage) setUsage(json.usage);
					if (json.code === 'ai_spend_cap') {
						setUsage(
							json.usage ?? {
								monthKey: '',
								spentUsd: 3,
								capUsd: 3,
								remainingUsd: 0,
								percentUsed: 100,
								limitReached: true,
								promptTokens: 0,
								completionTokens: 0,
								totalTokens: 0,
								capTokens: 0,
								remainingTokens: 0,
							},
						);
						throw new Error(
							json.error ||
								'Your monthly AI allowance is empty. It resets next month.',
						);
					}
					if (res.status === 403 || json.code === 'premium_required') {
						void refreshAccess();
						router.push('/subscribe?feature=ai');
					}
					throw new Error(json.error || 'Could not reach Krona AI.');
				}
				if (!res.body) {
					throw new Error('Could not reach Krona AI.');
				}

				let acc = '';
				let meta: AiChatResponseBody = {};
				let streamError: Error | null = null;
				const paintContent = () => {
					paintRaf = 0;
					const content = acc;
					setMessages((prev) =>
						prev.map((m) =>
							m.id === assistantId ? { ...m, content } : m,
						),
					);
				};
				const queuePaint = () => {
					if (!paintRaf) paintRaf = window.requestAnimationFrame(paintContent);
				};

				await readAiChatSse(res.body, abortController.signal, (event) => {
					if (streamError) return false;
					if (event.type === 'delta' && event.text) {
						acc += event.text;
						queuePaint();
						return;
					}
					if (event.type === 'meta') {
						meta = event;
						if (typeof event.reply === 'string' && !acc.trim()) {
							acc = event.reply;
						}
						if (event.usage) setUsage(event.usage);
						setMessages((prev) =>
							prev.map((m) =>
								m.id === assistantId
									? {
											...m,
											content: acc,
											actions: event.actions,
											views: event.views,
											effects: event.effects,
											projectAssignment: event.projectAssignment,
											images: event.images,
										}
									: m,
							),
						);
						return;
					}
					if (event.type === 'error') {
						streamError = new Error(
							event.code === 'ai_spend_cap'
								? event.error ||
									'Your monthly AI allowance is empty. It resets next month.'
								: event.error || 'Could not reach Krona AI.',
						);
						return false;
					}
				});
				if (paintRaf) {
					window.cancelAnimationFrame(paintRaf);
					paintContent();
				}
				if (streamError) throw streamError;

				if (meta.preferences) {
					setPreferences(meta.preferences);
					if (userId) {
						void saveUserAppSettings(
							userId,
							{
								ai: {
									preferences: meta.preferences,
									tone,
									voiceEnabled,
									voiceId,
								},
							},
							userEmail,
						);
					}
				}
				const reply = acc.trim() || meta.reply || 'Done.';
				if (!acc.trim() && reply) {
					setMessages((prev) =>
						prev.map((m) =>
							m.id === assistantId ? { ...m, content: reply } : m,
						),
					);
				}
				if (meta.actions?.length || meta.views?.length) {
					notifyTasksUpdated();
					notifyNotesUpdated();
					notifyRemindersUpdated();
					notifyRoutinesUpdated();
					notifyChallengesUpdated();
				}
				applyClientEffects(meta.effects);
				setAttachedFolders([]);
				setAttachedLocalFolders([]);
				setAttachedMedia([]);
				if (shouldSpeakReply) {
					if (isVoiceSessionActive()) setCommandListening(true);
					speakingRef.current = true;
					setAssistantSpeaking(true);
					interruptArmAtRef.current = Date.now() + 600;
					const spoken = buildSpokenAssistantLine({
						reply,
						actions: meta.actions,
						views: meta.views,
						effects: meta.effects,
						voiceMode: talkMode,
					});
					// Full spoken replies can run several minutes. Scale the
					// watchdog with length so stalls are caught without cutting
					// off healthy playback of long answers (TTS allows up to ~4k).
					const watchMs = Math.min(
						480_000,
						Math.max(25_000, 10_000 + spoken.length * 100),
					);
					let speechHandled = false;
					const finishSpeech = () => {
						if (speechHandled) return;
						speechHandled = true;
						window.clearTimeout(speakWatch);
						setAssistantSpeaking(false);
						resumeAfterSpeech();
					};
					const speakWatch = window.setTimeout(() => {
						if (!speakingRef.current) return;
						console.warn('[krona-ai] speech watchdog — forcing mic resume');
						void stopAssistantSpeech({ settle: false });
						finishSpeech();
					}, watchMs);
					void speakAssistantReply(spoken, {
						voice: voiceId,
						voiceMode: talkMode,
					}).finally(() => {
						finishSpeech();
					});
				} else {
					resumeAfterSpeech();
				}
			} catch (err) {
				if (paintRaf) window.cancelAnimationFrame(paintRaf);
				const aborted =
					(typeof DOMException !== 'undefined' &&
						err instanceof DOMException &&
						err.name === 'AbortError') ||
					(err instanceof Error && err.name === 'AbortError');
				if (aborted) {
					setMessages((prev) => {
						const last = prev[prev.length - 1];
						if (
							last?.id === assistantId &&
							!last.content.trim() &&
							!last.actions?.length &&
							!last.images?.length &&
							!last.views?.length
						) {
							return prev.slice(0, -1);
						}
						return prev;
					});
					resumeAfterSpeech();
					return;
				}
				const failReply =
					'I could not complete that request. Please try again.';
				setError(friendlyAiErrorMessage(err));
				setMessages((prev) => {
					const idx = prev.findIndex((m) => m.id === assistantId);
					if (idx >= 0) {
						const next = [...prev];
						const existing = next[idx];
						next[idx] = {
							...existing,
							content: existing.content.trim() || failReply,
						};
						return next;
					}
					return [...prev, newMessage('assistant', failReply)];
				});
				if (shouldSpeakReply) {
					if (isVoiceSessionActive()) setCommandListening(true);
					speakingRef.current = true;
					setAssistantSpeaking(true);
					interruptArmAtRef.current = Date.now() + 600;
					let speechHandled = false;
					const finishSpeech = () => {
						if (speechHandled) return;
						speechHandled = true;
						window.clearTimeout(speakWatch);
						setAssistantSpeaking(false);
						resumeAfterSpeech();
					};
					const speakWatch = window.setTimeout(() => {
						if (!speakingRef.current) return;
						void stopAssistantSpeech({ settle: false });
						finishSpeech();
					}, 20000);
					void speakAssistantReply(failReply, {
						voice: voiceId,
						voiceMode: talkMode,
					}).finally(() => {
						finishSpeech();
					});
				} else {
					resumeAfterSpeech();
				}
			} finally {
				if (chatAbortRef.current === abortController) {
					chatAbortRef.current = null;
				}
				if (!chatAbortRef.current) {
					sendingRef.current = false;
					setSending(false);
				}
			}
		},
		[
			input,
			hasAccess,
			messages,
			preferences,
			router,
			stopListening,
			userId,
			userEmail,
			tone,
			voiceEnabled,
			voiceId,
			attachedFolders,
			attachedLocalFolders,
			attachedMedia,
			voiceCommandsAllowed,
			talkMode,
			refreshAccess,
			setCommandListening,
			isVoiceSessionActive,
			resumeAfterSpeech,
			applyClientEffects,
			usage,
		],
	);

	sendMessageRef.current = sendMessage;

	/* Keep the panel inside the visible viewport on mobile Safari (URL bar / keyboard). */
	React.useEffect(() => {
		if (!open || typeof window === 'undefined') return;
		const root = document.documentElement;
		const vv = window.visualViewport;

		const sync = () => {
			if (vv) {
				root.style.setProperty('--krona-ai-vvh', `${Math.round(vv.height)}px`);
				root.style.setProperty(
					'--krona-ai-vv-top',
					`${Math.round(vv.offsetTop)}px`,
				);
				return;
			}
			root.style.setProperty(
				'--krona-ai-vvh',
				`${Math.round(window.innerHeight)}px`,
			);
			root.style.setProperty('--krona-ai-vv-top', '0px');
		};

		sync();
		vv?.addEventListener('resize', sync);
		vv?.addEventListener('scroll', sync);
		window.addEventListener('resize', sync);
		return () => {
			vv?.removeEventListener('resize', sync);
			vv?.removeEventListener('scroll', sync);
			window.removeEventListener('resize', sync);
			root.style.removeProperty('--krona-ai-vvh');
			root.style.removeProperty('--krona-ai-vv-top');
		};
	}, [open]);

	const onPanelResizePointerDown = React.useCallback(
		(event: React.PointerEvent<HTMLDivElement>) => {
			if (event.button !== 0 || !isAiDesktopViewport()) return;
			event.preventDefault();
			event.stopPropagation();
			const pointerId = event.pointerId;
			event.currentTarget.setPointerCapture(pointerId);
			const root = document.documentElement;
			root.style.setProperty('--krona-ai-resize-transition', 'none');
			root.dataset.aiResizing = 'true';
			const previousCursor = document.body.style.cursor;
			const previousUserSelect = document.body.style.userSelect;
			document.body.style.cursor = 'col-resize';
			document.body.style.userSelect = 'none';

			const onMove = (moveEvent: PointerEvent) => {
				if (moveEvent.pointerId !== pointerId) return;
				const pct =
					((window.innerWidth - moveEvent.clientX) / window.innerWidth) * 100;
				applyDesktopPanelWidth(pct);
			};
			const onUp = (upEvent: PointerEvent) => {
				if (upEvent.pointerId !== pointerId) return;
				window.removeEventListener('pointermove', onMove);
				window.removeEventListener('pointerup', onUp);
				window.removeEventListener('pointercancel', onUp);
				persistPanelWidth();
				root.style.removeProperty('--krona-ai-resize-transition');
				delete root.dataset.aiResizing;
				document.body.style.cursor = previousCursor;
				document.body.style.userSelect = previousUserSelect;
			};

			window.addEventListener('pointermove', onMove);
			window.addEventListener('pointerup', onUp);
			window.addEventListener('pointercancel', onUp);
		},
		[applyDesktopPanelWidth, persistPanelWidth],
	);

	if (!open) return null;

	const locked = hasAccess !== true;
	const usageExhausted = Boolean(usage?.limitReached);
	const displayName = resolveAssistantName(assistantName);
	const hasComposerAttachments =
		attachedFolders.length > 0 ||
		attachedLocalFolders.length > 0 ||
		attachedMedia.length > 0;
	const canEnterTalkMode =
		voiceCommandsAllowed &&
		voiceSupported &&
		hasAccess === true &&
		!usageExhausted;
	/** Empty composer → Talk (waveform). Typing/attachments/sending → Send. */
	const showTalkPrimary =
		canEnterTalkMode &&
		!input.trim() &&
		!hasComposerAttachments &&
		!sending;
	const micDisabled = sending;
	const micLabel = listening ? 'Stop voice typing' : 'Voice typing';

	const exitTalkMode = () => {
		void stopAssistantSpeech({ settle: false });
		speakingRef.current = false;
		setAssistantSpeaking(false);
		speakNextReplyRef.current = false;
		sendAfterVoiceRef.current = false;
		stopListening({ abort: true, releaseWake: true });
		endVoiceSession();
	};

	const enterTalkMode = () => {
		if (!canEnterTalkMode) return;
		beginVoiceSession();
		void startListening({ mode: 'talk' });
	};

	const talkStatusLabel = sending
		? 'Thinking'
		: assistantSpeaking
			? 'Talking'
			: listening
				? 'Hearing'
				: 'Speak';

	return (
		<Box
			component="aside"
			aria-label={`${displayName} AI chat`}
			onDragEnter={handleFolderDragEnter}
			onDragLeave={handleFolderDragLeave}
			onDragOver={handleFolderDragOver}
			onDrop={handleFolderDrop}
			sx={{
				position: 'fixed',
				/* visualViewport vars keep the panel inside mobile browser chrome */
				top: 'var(--krona-ai-vv-top, 0px)',
				right: 0,
				width: { xs: '100%', md: 'var(--krona-ai-panel-width, 25%)' },
				height: 'var(--krona-ai-vvh, 100dvh)',
				maxHeight: 'var(--krona-ai-vvh, 100dvh)',
				zIndex: 1400,
				display: 'flex',
				flexDirection: 'column',
				/* Match the app background: a viewport-sized gradient pinned to the
				   right edge renders the same slice as `attachment: fixed`, without
				   the per-frame repaint that stutters the slide-in. */
				backgroundImage: 'var(--krona-bg-gradient)',
				backgroundSize: '100vw 100vh',
				backgroundPosition: 'right top',
				backgroundRepeat: 'no-repeat',
				borderLeft: '1px solid var(--krona-surface-border)',
				transform: entered ? 'none' : 'translateX(100%)',
				transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
				willChange: 'transform',
				'@media (prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
				/* Older browsers without dvh / visualViewport */
				'@supports not (height: 100dvh)': {
					height: '100vh',
					maxHeight: '100vh',
				},
			}}
		>
			<Box
				role="separator"
				aria-orientation="vertical"
				aria-label="Resize AI panel"
				onPointerDown={onPanelResizePointerDown}
				onDoubleClick={(event) => {
					event.preventDefault();
					event.stopPropagation();
					resetPanelWidth();
				}}
				sx={{
					display: { xs: 'none', md: 'block' },
					position: 'absolute',
					top: 0,
					bottom: 0,
					left: 0,
					width: 10,
					ml: '-5px',
					zIndex: 30,
					cursor: 'col-resize',
					touchAction: 'none',
					userSelect: 'none',
					'&::after': {
						content: '""',
						position: 'absolute',
						top: 0,
						bottom: 0,
						left: '50%',
						width: 2,
						transform: 'translateX(-50%)',
						borderRadius: 1,
						bgcolor: 'transparent',
						transition: 'background-color 0.15s ease',
					},
					'&:hover::after, &:focus-visible::after': {
						bgcolor: 'var(--krona-accent)',
					},
					'html[data-ai-resizing="true"] &::after': {
						bgcolor: 'var(--krona-accent)',
					},
				}}
			/>
			{folderDragOver && !locked ? (
				<Box
					aria-hidden
					sx={{
						position: 'absolute',
						inset: 0,
						zIndex: 20,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						pointerEvents: 'none',
						bgcolor: 'var(--krona-accent-soft-bg)',
						border: '2px dashed var(--krona-accent)',
						borderRadius: 0,
					}}
				>
					<Typography
						level="title-md"
						sx={{
							color: 'var(--krona-text)',
							fontWeight: 700,
							px: 2,
							textAlign: 'center',
						}}
					>
						Drop files or a folder to attach
					</Typography>
				</Box>
			) : null}
			<input
				ref={localFolderInputRef}
				type="file"
				multiple
				hidden
				onChange={(e) => {
					void handleLocalFolderInputChange(e);
				}}
				{...({
					webkitdirectory: '',
					directory: '',
				} as React.InputHTMLAttributes<HTMLInputElement>)}
			/>
			<input
				ref={fileInputRef}
				type="file"
				accept={`image/jpeg,image/png,image/webp,image/gif,${AI_FILE_ACCEPT}`}
				multiple
				hidden
				onChange={(event) => {
					void handleFileInputChange(event);
				}}
			/>
			<Box
				sx={{
					...kronaNavBarSx,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 1,
					px: 2,
					py: 1.5,
					minHeight: 'var(--krona-top-height, 60px)',
				}}
			>
				<Box
					sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}
				>
					{historyOpen && !locked ? (
						<>
							<Tooltip title="Back to AI chat" placement="bottom">
								<IconButton
									size="sm"
									aria-label="Back to AI chat"
									onClick={() => setHistoryOpen(false)}
									sx={kronaSecondaryIconButtonSx}
								>
									<ArrowLeft size={16} />
								</IconButton>
							</Tooltip>
							<Typography
								level="title-sm"
								sx={{ color: 'var(--krona-text)', fontWeight: 700 }}
							>
								Chat history
							</Typography>
						</>
					) : (
						<Logo height={20} width={75} />
					)}
					{!historyOpen ? (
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
							AI
						</Typography>
					) : null}
					{usage && !historyOpen ? (
						<Tooltip
							variant="soft"
							placement="bottom-start"
							sx={{
								bgcolor: 'rgba(12, 14, 24, 0.64)',
								backdropFilter: 'blur(18px) saturate(180%)',
								WebkitBackdropFilter: 'blur(18px) saturate(180%)',
								border: '1px solid var(--krona-surface-border)',
								color: 'var(--krona-text)',
								px: 1,
								py: 0.5,
							}}
							title={
								<Box sx={{ display: 'grid', gap: 0.15 }}>
									<Typography
										level="body-xs"
										sx={{ fontWeight: 700, fontSize: 10, color: 'inherit' }}
									>
										{formatTokenCount(usage.totalTokens)} tokens used this month
									</Typography>
									<Typography
										level="body-xs"
										sx={{ fontSize: 9.5, color: 'inherit' }}
									>
										{formatTokenCount(usage.promptTokens)} in ·{' '}
										{formatTokenCount(usage.completionTokens)} out
									</Typography>
									<Typography
										level="body-xs"
										sx={{ fontSize: 9.5, color: 'inherit' }}
									>
										{usage.limitReached
											? 'Allowance empty — resets next month'
											: `${formatCompactTokens(usage.remainingTokens)} of ${formatCompactTokens(usage.capTokens)} tokens left this month`}
									</Typography>
								</Box>
							}
						>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 0.75,
									minWidth: 0,
									ml: 0.25,
									cursor: 'default',
								}}
							>
								<AiUsagePie
									percentRemaining={100 - usage.percentUsed}
									empty={usage.limitReached}
								/>
								<Typography
									level="body-xs"
									sx={{
										color: usage.limitReached
											? 'rgba(248, 113, 113, 0.95)'
											: 'var(--krona-text-muted)',
										fontWeight: 600,
										fontSize: 11,
										whiteSpace: 'nowrap',
									}}
								>
									{usage.limitReached
										? 'Empty'
										: formatPercentRemaining(100 - usage.percentUsed)}
								</Typography>
							</Box>
						</Tooltip>
					) : null}
				</Box>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
					{!locked ? (
						<>
							{!historyOpen ? (
								<>
									<Tooltip title="Chat history" placement="bottom">
										<IconButton
											size="sm"
											aria-label="Chat history"
											onClick={() => {
												setHistoryOpen(true);
												setPrefsOpen(false);
											}}
											sx={kronaSecondaryIconButtonSx}
										>
											<History size={16} />
										</IconButton>
									</Tooltip>
									<Tooltip title="AI preferences" placement="bottom">
										<IconButton
											size="sm"
											aria-label="AI preferences"
											aria-pressed={prefsOpen}
											onClick={() => setPrefsOpen((v) => !v)}
											sx={kronaSecondaryIconButtonSx}
										>
											<Settings2 size={16} />
										</IconButton>
									</Tooltip>
								</>
							) : null}
						</>
					) : null}
					{!historyOpen ? (
						<Tooltip title="Close AI chat" placement="bottom">
							<IconButton
								size="sm"
								aria-label="Close AI chat"
								onClick={() => setOpen(false)}
								sx={kronaSecondaryIconButtonSx}
							>
								<X size={16} />
							</IconButton>
						</Tooltip>
					) : null}
				</Box>
			</Box>

			{prefsOpen && !locked ? (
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
					<Button
						size="sm"
						variant="soft"
						onClick={() => void persistAiSettings({ preferences })}
						sx={{ alignSelf: 'flex-start' }}
					>
						Save preferences
					</Button>
				</Box>
			) : null}

			{historyOpen && !locked ? (
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						overflowY: 'auto',
						px: 1.5,
						py: 1.5,
					}}
				>
					{conversations.length === 0 ? (
						<Box
							sx={{
								height: '100%',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								px: 3,
								textAlign: 'center',
							}}
						>
							<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
								No past conversations yet. Close Krona AI to save this chat.
							</Typography>
						</Box>
					) : (
						<Box sx={{ display: 'grid', gap: 0.75 }}>
							{conversations.map((conversation) => {
								const selected = conversation.id === activeConversationId;
								return (
									<Box
										key={conversation.id}
										onClick={() => openConversationFromHistory(conversation)}
										sx={{
											display: 'flex',
											alignItems: 'center',
											gap: 0.75,
											px: 1.25,
											py: 1,
											borderRadius: '14px',
											cursor: 'pointer',
											bgcolor: selected
												? 'var(--krona-secondary-bg)'
												: 'transparent',
											'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
										}}
									>
										<Box sx={{ minWidth: 0, flex: 1 }}>
											<Typography
												level="body-sm"
												sx={{
													color: 'var(--krona-text)',
													fontWeight: 600,
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												}}
											>
												{conversation.title || 'Chat'}
											</Typography>
											<Typography
												level="body-xs"
												sx={{ color: 'var(--krona-text-muted)' }}
											>
												{formatConversationTime(conversation.updatedAt)}
											</Typography>
										</Box>
										<Tooltip title="Delete conversation" placement="left">
											<IconButton
												size="sm"
												aria-label="Delete conversation"
												onClick={(event) => {
													event.stopPropagation();
													removeConversationFromHistory(conversation.id);
												}}
												sx={kronaSecondaryIconButtonSx}
											>
												<Trash2 size={14} />
											</IconButton>
										</Tooltip>
									</Box>
								);
							})}
						</Box>
					)}
				</Box>
			) : locked ? (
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
						startDecorator={<Zap size={16} aria-hidden />}
						sx={{ ...kronaPrimaryButtonSx, mt: 1 }}
					>
						Upgrade to Pro
					</Button>
				</Box>
			) : (
				<>
					{talkMode ? (
						<Box
							sx={{
								flex: 1,
								minHeight: 0,
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'center',
								px: 3,
								py: 2,
								gap: 2.5,
							}}
						>
							<Box
								component="button"
								type="button"
								aria-label={talkStatusLabel}
								onClick={() => {
									if (sending) {
										stopGenerating();
										return;
									}
									if (assistantSpeaking || speakingRef.current) {
										void stopAssistantSpeech({ settle: false });
										speakingRef.current = false;
										setAssistantSpeaking(false);
										interruptArmAtRef.current = 0;
										resumeAfterSpeech();
										return;
									}
									if (listening) {
										sendAfterVoiceRef.current = false;
										stopListening({ abort: true, releaseWake: false });
										return;
									}
									void startListening({ mode: 'talk' });
								}}
								sx={{
									position: 'relative',
									width: 168,
									height: 168,
									borderRadius: '50%',
									border: 'none',
									cursor: 'pointer',
									display: 'grid',
									placeItems: 'center',
									p: 0,
									background: 'transparent',
									isolation: 'isolate',
									animation: sending
										? 'kronaTalkPulseThink 2.4s ease-in-out infinite'
										: assistantSpeaking
											? 'kronaTalkPulseTalk 2s ease-in-out infinite'
											: listening
												? 'kronaTalkPulseHear 2.2s ease-in-out infinite'
												: 'kronaTalkPulseIdle 3.2s ease-in-out infinite',
									'@keyframes kronaTalkPulseIdle': {
										'0%, 100%': { transform: 'scale(1)' },
										'50%': { transform: 'scale(1.02)' },
									},
									'@keyframes kronaTalkPulseHear': {
										'0%, 100%': { transform: 'scale(0.985)' },
										'50%': { transform: 'scale(1.035)' },
									},
									'@keyframes kronaTalkPulseTalk': {
										'0%, 100%': { transform: 'scale(0.98)' },
										'50%': { transform: 'scale(1.04)' },
									},
									'@keyframes kronaTalkPulseThink': {
										'0%, 100%': { transform: 'scale(0.99)' },
										'50%': { transform: 'scale(1.025)' },
									},
									'&::before': {
										content: '""',
										position: 'absolute',
										inset: -14,
										borderRadius: '50%',
										background:
											'color-mix(in srgb, var(--krona-accent) 22%, transparent)',
										opacity: listening || assistantSpeaking || sending ? 0.9 : 0.45,
										filter: 'blur(10px)',
										zIndex: 0,
										animation:
											listening || assistantSpeaking
												? 'kronaTalkGlow 2.4s ease-in-out infinite'
												: 'none',
									},
									'@keyframes kronaTalkGlow': {
										'0%, 100%': { opacity: 0.4, transform: 'scale(0.97)' },
										'50%': { opacity: 0.7, transform: 'scale(1.03)' },
									},
								}}
							>
								<Box
									sx={{
										position: 'relative',
										zIndex: 1,
										width: '100%',
										height: '100%',
										borderRadius: '50%',
										display: 'grid',
										placeItems: 'center',
										background: 'var(--krona-accent-gradient)',
										boxShadow: '0 12px 40px color-mix(in srgb, var(--krona-accent) 35%, transparent)',
									}}
								>
									<Box
										sx={{
											width: 90,
											height: 90,
											display: 'grid',
											placeItems: 'center',
											'& img, & svg': {
												filter: 'brightness(0) invert(1)',
											},
										}}
									>
										<Logo width={83} height={83} variant="app" />
									</Box>
								</Box>
							</Box>
							<Typography
								level="title-md"
								sx={{
									color: 'var(--krona-text)',
									fontWeight: 650,
									letterSpacing: '0.02em',
									minHeight: '1.5em',
								}}
							>
								{talkStatusLabel}
							</Typography>
							{error ? (
								<Typography
									level="body-sm"
									sx={{ color: '#f87171', textAlign: 'center', maxWidth: 280 }}
								>
									{error}
								</Typography>
							) : null}
						</Box>
					) : (
					<Box
						ref={listRef}
						sx={{
							flex: 1,
							minHeight: 0,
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
										gap: '8px',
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
												emoji: '⏰',
												text: 'Remind me tomorrow at 9 AM to review Launch',
											},
											{
												emoji: '🏆',
												text: 'Add Finish landing page to today’s challenges',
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
												borderRadius: '16px',
												cursor: 'pointer',
												appearance: 'none',
												WebkitAppearance: 'none',
												font: 'inherit',
												textAlign: 'left',
												color: 'var(--krona-text)',
												bgcolor: 'var(--krona-secondary-bg)',
											border: '1px solid var(--krona-surface-border)',
												'&:hover': {
													bgcolor: 'var(--krona-overlay-hover)',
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
												borderRadius: '18px',
												bgcolor: 'var(--krona-accent-22)',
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
								{message.images?.length ? (
									<Box
										sx={{
											display: 'flex',
											flexWrap: 'wrap',
											justifyContent:
												message.role === 'user' ? 'flex-end' : 'flex-start',
											gap: 0.6,
											mb: message.content &&
												message.content !== DEFAULT_ATTACH_PROMPT
												? 0.75
												: 0,
										}}
									>
										{message.images.map((image, index) => (
											<Box
												key={`${message.id}-img-${index}`}
												component="img"
												src={image.src}
												alt={image.name}
												title={image.name}
												sx={{
													maxWidth:
														(message.images?.length ?? 0) > 1 ? 112 : 220,
													maxHeight: 180,
													width: 'auto',
													height: 'auto',
													borderRadius: '14px',
													objectFit: 'cover',
													display: 'block',
											border: '1px solid var(--krona-surface-border)',
												}}
											/>
										))}
									</Box>
								) : null}
								{message.role === 'assistant' ||
								(message.content &&
									!(
										message.images?.length &&
										message.content === DEFAULT_ATTACH_PROMPT
									)) ? (
									<Typography
										component="div"
										level="body-sm"
										sx={{
											color: 'var(--krona-text)',
											wordBreak: 'break-word',
											...(message.role === 'assistant'
												? { opacity: 0.95, lineHeight: 1.5 }
												: { whiteSpace: 'pre-wrap' }),
										}}
									>
										{message.role === 'assistant'
											? renderAssistantContent(message.content)
											: message.content}
									</Typography>
								) : null}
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
											flexDirection: 'column',
											gap: 0.75,
										}}
									>
										{message.views.map((view) => (
											<AiChatEntityRow
												key={`${view.kind}-${view.href}`}
												view={view}
												onNavigate={openView}
											/>
										))}
									</Box>
								) : null}
								{message.projectAssignment ? (
									<Box
										sx={{
											mt: 1,
											display: 'flex',
											flexDirection: 'column',
											gap: 0.75,
										}}
									>
										{message.projectAssignment.projects.map((project) => (
											<AiChatEntityRow
												key={`assign-${message.projectAssignment?.taskId}-${project.id}`}
												view={{
													kind: 'project',
													label: `Assign to ${project.name}`,
													title: project.name,
													subtitle: 'Project',
													href: `/projects?project=${encodeURIComponent(project.id)}`,
													projectId: project.id,
												}}
												trailingLabel="Assign"
												onNavigate={() => {
													void sendMessage(
														`Assign the task with verified task_id "${message.projectAssignment?.taskId}" to the project with verified project_id "${project.id}".`,
														`Assign “${message.projectAssignment?.taskName}” to “${project.name}”`,
													);
												}}
											/>
										))}
										<Button
											size="sm"
											variant="plain"
											disabled={sending}
											onClick={() => {
												void sendMessage(
													`Keep the newly created task "${message.projectAssignment?.taskName}" unassigned. Do not call a tool.`,
													'Keep it unassigned',
												);
											}}
											sx={{
												alignSelf: 'flex-start',
												color: 'var(--krona-text-muted)',
												fontSize: 12,
											}}
										>
											Keep unassigned
										</Button>
									</Box>
								) : null}
							</Box>
						))}
						{!talkMode &&
						sending &&
						(!messages.length ||
							(messages[messages.length - 1]?.role === 'assistant' &&
								!messages[messages.length - 1]?.content?.trim() &&
								!messages[messages.length - 1]?.views?.length &&
								!messages[messages.length - 1]?.actions?.length)) ? (
							<Box
								aria-live="polite"
								aria-label={`Thinking ${thinkingSeconds} seconds`}
								sx={{
									alignSelf: 'flex-start',
									display: 'inline-flex',
									alignItems: 'center',
									gap: 0.7,
									px: 0.25,
									py: 0.35,
									color: 'var(--krona-text-muted)',
									userSelect: 'none',
								}}
							>
								<Grip size={14} strokeWidth={1.75} aria-hidden />
								<Typography
									level="body-sm"
									sx={{
										color: 'inherit',
										fontWeight: 500,
										letterSpacing: '0.01em',
									}}
								>
									Thinking
								</Typography>
								<Box
									component="span"
									aria-hidden
									sx={{
										width: 3,
										height: 3,
										borderRadius: '50%',
										bgcolor: 'currentColor',
										opacity: 0.7,
										flexShrink: 0,
									}}
								/>
								<Typography
									level="body-sm"
									sx={{
										color: 'inherit',
										fontWeight: 500,
										fontVariantNumeric: 'tabular-nums',
										minWidth: '1.6em',
									}}
								>
									{thinkingSeconds}s
								</Typography>
							</Box>
						) : null}
					</Box>
					)}

					{!talkMode && error ? (
						<Typography level="body-xs" sx={{ color: '#f87171', px: 2, pb: 1 }}>
							{error}
						</Typography>
					) : null}

					<Box
						sx={{
							borderTop: '1px solid var(--krona-surface-border)',
							px: 1.5,
							pt: 1.25,
							pb: {
								xs: 'max(12px, env(safe-area-inset-bottom, 0px))',
								md: 1.25,
							},
							display: 'flex',
							flexDirection: 'column',
							gap: 1,
							flexShrink: 0,
						}}
					>
						{attachedFolders.length > 0 ||
						attachedLocalFolders.length > 0 ||
						attachedMedia.length > 0 ? (
							<Box
								sx={{
									display: 'flex',
									flexWrap: 'wrap',
									alignItems: 'flex-end',
									gap: 0.5,
									order: 2,
								}}
							>
								{attachedFolders.map((folder) => (
									<Box
										key={folder.id}
										sx={{
											display: 'inline-flex',
											alignItems: 'center',
											gap: 0.5,
											maxWidth: '100%',
											px: 0.85,
											py: 0.35,
											borderRadius: '999px',
											bgcolor: 'var(--krona-accent-soft-bg)',
											border: '1px solid var(--krona-surface-border)',
										}}
									>
										<FolderKanban size={12} />
										<Typography
											level="body-xs"
											sx={{
												color: 'var(--krona-text)',
												fontWeight: 600,
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
												maxWidth: 140,
											}}
										>
											{folder.name}
										</Typography>
										<IconButton
											size="sm"
											variant="plain"
											aria-label={`Remove ${folder.name}`}
											disabled={sending}
											onClick={() =>
												setAttachedFolders((prev) =>
													prev.filter((f) => f.id !== folder.id),
												)
											}
											sx={{
												'--IconButton-size': '16px',
												minWidth: 18,
												minHeight: 18,
												p: 0,
												color: 'var(--krona-text-muted)',
											}}
										>
											<X size={11} />
										</IconButton>
									</Box>
								))}
								{attachedLocalFolders.map((folder) => (
									<Box
										key={folder.id}
										sx={{
											display: 'inline-flex',
											alignItems: 'center',
											gap: 0.5,
											maxWidth: '100%',
											px: 0.85,
											py: 0.35,
											borderRadius: '999px',
											bgcolor: 'var(--krona-accent-soft-bg)',
											border: '1px solid var(--krona-surface-border)',
										}}
									>
										{folder.files.length === 1 ? (
											<FileText size={12} />
										) : (
											<Folder size={12} />
										)}
										<Typography
											level="body-xs"
											sx={{
												color: 'var(--krona-text)',
												fontWeight: 600,
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
												maxWidth: 140,
											}}
											title={`${folder.files.length} file${folder.files.length === 1 ? '' : 's'}`}
										>
											{folder.name}
										</Typography>
										<IconButton
											size="sm"
											variant="plain"
											aria-label={`Remove ${folder.name}`}
											disabled={sending || localAttachBusy}
											onClick={() =>
												setAttachedLocalFolders((prev) =>
													prev.filter((f) => f.id !== folder.id),
												)
											}
											sx={{
												'--IconButton-size': '16px',
												minWidth: 18,
												minHeight: 18,
												p: 0,
												color: 'var(--krona-text-muted)',
											}}
										>
											<X size={11} />
										</IconButton>
									</Box>
								))}
								{attachedMedia.map((media) => (
									<Box
										key={media.id}
										sx={{
											position: 'relative',
											width: 48,
											height: 48,
											flexShrink: 0,
											borderRadius: '14px',
											border: '1px solid var(--krona-surface-border)',
											overflow: 'hidden',
										}}
									>
										<Box
											component="img"
											src={media.previewUrl}
											alt=""
											sx={{
												width: '100%',
												height: '100%',
												objectFit: 'cover',
											}}
										/>
										<IconButton
											size="sm"
											variant="plain"
											aria-label={`Remove ${media.name}`}
											disabled={sending || localAttachBusy}
											onClick={() =>
												setAttachedMedia((prev) =>
													prev.filter((item) => item.id !== media.id),
												)
											}
											sx={{
												'--IconButton-size': '16px',
												position: 'absolute',
												top: 2,
												right: 2,
												minWidth: 16,
												minHeight: 16,
												p: 0,
												color: '#fff',
												bgcolor: 'rgba(0, 0, 0, 0.64)',
												'&:hover': { bgcolor: 'rgba(0, 0, 0, 0.82)' },
											}}
										>
											<X size={11} />
										</IconButton>
									</Box>
								))}
							</Box>
						) : null}
						{!talkMode ? (
						<Textarea
							className="krona-ai-composer"
							minRows={1}
							maxRows={12}
							value={input}
							disabled={sending}
							slotProps={{
								textarea: {
									ref: composerTextareaRef,
								},
							}}
							placeholder={
								listening
									? 'Listening…'
									: attachedFolders.length ||
										  attachedLocalFolders.length ||
										  attachedMedia.length
										? `Ask about ${[
												...attachedFolders.map((f) => f.name),
												...attachedLocalFolders.map((f) => f.name),
												...attachedMedia.map((media) => media.name),
											].join(', ')}…`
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
								order: 1,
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
						) : null}
						<Box
							sx={{
								order: 3,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'flex-end',
								gap: 0.75,
								flexShrink: 0,
								minHeight: 32,
							}}
						>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'flex-end',
									gap: 0.75,
									flexShrink: 0,
								}}
							>
								{!locked ? (
									<Dropdown
										onOpenChange={(_, openMenu) => {
											if (openMenu) void loadProjectFolders();
										}}
									>
										<MenuButton
											slots={{ root: IconButton }}
											slotProps={{
												root: {
													size: 'sm',
													disabled: sending || localAttachBusy,
													'aria-label': 'Attach files or folders for reference',
													sx: {
														...kronaSecondaryIconButtonSx,
														color:
															attachedFolders.length > 0 ||
															attachedLocalFolders.length > 0 ||
															attachedMedia.length > 0
																? 'var(--krona-accent)'
																: undefined,
													},
												},
											}}
										>
											{localAttachBusy ? (
												<CircularProgress size="sm" />
											) : (
												<Paperclip size={16} />
											)}
										</MenuButton>
										<Menu
											placement="top-end"
											sx={{
												...kronaMenuSx,
												minWidth: 220,
												maxWidth: 280,
												maxHeight: 320,
												overflow: 'auto',
											}}
										>
											<MenuItem
												sx={kronaMenuItemSx}
												disabled={
													localAttachBusy ||
													(attachedMedia.length >= MAX_MEDIA_ATTACHMENTS &&
														attachedLocalFolders.length >=
															MAX_LOCAL_ATTACHMENTS)
												}
												onClick={() => fileInputRef.current?.click()}
											>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 1,
														minWidth: 0,
														width: '100%',
													}}
												>
													<ImageIcon size={14} />
													<Typography level="body-sm" sx={{ flex: 1 }}>
														Images or files…
													</Typography>
												</Box>
											</MenuItem>
											<MenuItem disabled sx={kronaMenuItemSx}>
												<Typography
													level="body-xs"
													sx={{
														color: 'var(--krona-text-muted)',
														whiteSpace: 'normal',
														lineHeight: 1.35,
													}}
												>
													3 images max (8 MB each). Text/code files are
													temporary and capped at 48 KB of AI context.
												</Typography>
											</MenuItem>
											<MenuItem
												sx={kronaMenuItemSx}
												disabled={
													localAttachBusy ||
													attachedLocalFolders.length >= MAX_LOCAL_ATTACHMENTS
												}
												onClick={() => localFolderInputRef.current?.click()}
											>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 1,
														minWidth: 0,
														width: '100%',
													}}
												>
													<Folder size={14} />
													<Typography level="body-sm" sx={{ flex: 1 }}>
														Folder from this computer…
													</Typography>
												</Box>
											</MenuItem>
											<MenuItem disabled sx={kronaMenuItemSx}>
												<Typography
													level="body-xs"
													sx={{
														fontWeight: 700,
														color: 'var(--krona-text-muted)',
													}}
												>
													Krona folder (max {MAX_ATTACHED_PROJECTS})
												</Typography>
											</MenuItem>
											{projectsLoading ? (
												<MenuItem disabled sx={kronaMenuItemSx}>
													Loading…
												</MenuItem>
											) : projectOptions.length === 0 ? (
												<MenuItem disabled sx={kronaMenuItemSx}>
													No projects yet
												</MenuItem>
											) : (
												projectOptions.map((project) => {
													const attached = attachedFolders.some(
														(f) => f.id === project.id,
													);
													return (
														<MenuItem
															key={project.id}
															selected={attached}
															sx={kronaMenuItemSx}
															onClick={() => toggleAttachedFolder(project)}
														>
															<Box
																sx={{
																	display: 'flex',
																	alignItems: 'center',
																	gap: 1,
																	minWidth: 0,
																	width: '100%',
																}}
															>
																<FolderKanban size={14} />
																<Typography
																	level="body-sm"
																	sx={{
																		flex: 1,
																		overflow: 'hidden',
																		textOverflow: 'ellipsis',
																		whiteSpace: 'nowrap',
																	}}
																>
																	{project.name}
																</Typography>
																{attached ? (
																	<Typography
																		level="body-xs"
																		sx={{ color: 'var(--krona-text-muted)' }}
																	>
																		On
																	</Typography>
																) : null}
															</Box>
														</MenuItem>
													);
												})
											)}
										</Menu>
									</Dropdown>
								) : null}
								{voiceSupported && !talkMode ? (
									<IconButton
										size="sm"
										aria-label={micLabel}
										disabled={micDisabled}
										onClick={() => {
											if (listening && listenModeRef.current === 'dictation') {
												sendAfterVoiceRef.current = false;
												stopListening({ abort: true });
												return;
											}
											void startListening({ mode: 'dictation' });
										}}
										sx={{
											...kronaSecondaryIconButtonSx,
											color:
												listening && listenModeRef.current === 'dictation'
													? '#f87171'
													: undefined,
											opacity: micDisabled ? 0.45 : 1,
										}}
									>
										{listening && listenModeRef.current === 'dictation' ? (
											<MicOff size={16} />
										) : (
											<Mic size={16} />
										)}
									</IconButton>
								) : null}
								{sending ? (
									<IconButton
										size="sm"
										aria-label="Pause"
										onClick={() => stopGenerating()}
										sx={kronaPrimaryIconButtonSx}
									>
										<Pause size={16} />
									</IconButton>
								) : talkMode ? (
									<IconButton
										size="sm"
										aria-label="Exit voice conversation"
										onClick={() => exitTalkMode()}
										sx={kronaPrimaryIconButtonSx}
									>
										<X size={16} />
									</IconButton>
								) : showTalkPrimary ? (
									<IconButton
										size="sm"
										aria-label="Talk with AI"
										onClick={() => enterTalkMode()}
										sx={kronaPrimaryIconButtonSx}
									>
										<AudioLines size={16} />
									</IconButton>
								) : (
									<IconButton
										size="sm"
										aria-label="Send"
										disabled={
											(!input.trim() && !hasComposerAttachments) ||
											usageExhausted
										}
										onClick={() => void sendMessage()}
										sx={kronaPrimaryIconButtonSx}
									>
										<Send size={16} />
									</IconButton>
								)}
							</Box>
						</Box>
					</Box>
				</>
			)}
		</Box>
	);
}
