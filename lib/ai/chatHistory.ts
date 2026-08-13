import type { AiChatMessage } from '@/lib/ai/types';

export type AiChatConversation = {
	id: string;
	createdAt: string;
	updatedAt: string;
	title: string;
	messages: AiChatMessage[];
};

const HISTORY_KEY_PREFIX = 'krona:ai-chat-conversations:';
const ACTIVE_KEY_PREFIX = 'krona:ai-chat-active:';
const LEGACY_HISTORY_PREFIX = 'krona:ai-chat-history:';
const LEGACY_HISTORY_KEY = 'krona:ai-chat-history';
const MAX_CONVERSATIONS = 30;
const MAX_MESSAGES = 40;

function conversationsKey(userId: string): string {
	return `${HISTORY_KEY_PREFIX}${userId}`;
}

function activeKey(userId: string): string {
	return `${ACTIVE_KEY_PREFIX}${userId}`;
}

export function newAiConversationId(): string {
	return `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function conversationTitle(messages: AiChatMessage[]): string {
	const firstUser = messages.find(
		(message) => message.role === 'user' && message.content.trim(),
	);
	if (!firstUser) return 'New chat';
	const text = firstUser.content.replace(/\s+/g, ' ').trim();
	return text.length > 48 ? `${text.slice(0, 45)}…` : text;
}

export function formatConversationTime(iso: string): string {
	const then = new Date(iso).getTime();
	if (!Number.isFinite(then)) return '';
	const mins = Math.max(0, Math.round((Date.now() - then) / 60_000));
	if (mins < 1) return 'Just now';
	if (mins < 60) return `${mins}m ago`;
	const hours = Math.round(mins / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.round(hours / 24);
	if (days < 7) return `${days}d ago`;
	return new Date(iso).toLocaleDateString(undefined, {
		month: 'short',
		day: 'numeric',
	});
}

function isConversation(value: unknown): value is AiChatConversation {
	if (!value || typeof value !== 'object') return false;
	const row = value as AiChatConversation;
	return (
		typeof row.id === 'string' &&
		typeof row.title === 'string' &&
		Array.isArray(row.messages)
	);
}

function slimMessages(messages: AiChatMessage[]): AiChatMessage[] {
	return messages.slice(-MAX_MESSAGES).map((message) => {
		const { images: _images, ...rest } = message;
		return rest;
	});
}

export function clearAllAiHistoryStorage(): void {
	try {
		const keys: string[] = [];
		for (let i = 0; i < localStorage.length; i += 1) {
			const key = localStorage.key(i);
			if (
				key &&
				(key === LEGACY_HISTORY_KEY ||
					key.startsWith(LEGACY_HISTORY_PREFIX) ||
					key.startsWith(HISTORY_KEY_PREFIX) ||
					key.startsWith(ACTIVE_KEY_PREFIX))
			) {
				keys.push(key);
			}
		}
		for (const key of keys) localStorage.removeItem(key);
	} catch {
		/* ignore */
	}
}

function readLegacyMessages(userId: string): AiChatMessage[] {
	try {
		const raw =
			localStorage.getItem(`${LEGACY_HISTORY_PREFIX}${userId}`) ??
			localStorage.getItem(LEGACY_HISTORY_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw) as AiChatMessage[];
		if (!Array.isArray(parsed)) return [];
		return parsed.slice(-MAX_MESSAGES);
	} catch {
		return [];
	}
}

export function loadConversations(userId: string | null): AiChatConversation[] {
	if (!userId || typeof window === 'undefined') return [];
	try {
		const raw = localStorage.getItem(conversationsKey(userId));
		if (raw) {
			const parsed = JSON.parse(raw) as unknown;
			if (Array.isArray(parsed)) {
				return parsed.filter(isConversation).slice(0, MAX_CONVERSATIONS);
			}
		}
		const legacy = readLegacyMessages(userId);
		if (!legacy.length) return [];
		const migrated: AiChatConversation = {
			id: newAiConversationId(),
			createdAt: legacy[0]?.createdAt ?? new Date().toISOString(),
			updatedAt: legacy[legacy.length - 1]?.createdAt ?? new Date().toISOString(),
			title: conversationTitle(legacy),
			messages: legacy,
		};
		saveConversations(userId, [migrated]);
		try {
			localStorage.removeItem(`${LEGACY_HISTORY_PREFIX}${userId}`);
			localStorage.removeItem(LEGACY_HISTORY_KEY);
		} catch {
			/* ignore */
		}
		return [migrated];
	} catch {
		return [];
	}
}

export function saveConversations(
	userId: string,
	conversations: AiChatConversation[],
): void {
	const trimmed = conversations.slice(0, MAX_CONVERSATIONS).map((conv) => ({
		...conv,
		messages: slimMessages(conv.messages),
	}));
	try {
		localStorage.setItem(conversationsKey(userId), JSON.stringify(trimmed));
	} catch {
		try {
			localStorage.setItem(
				conversationsKey(userId),
				JSON.stringify(
					trimmed.map((conv) => ({
						...conv,
						messages: conv.messages.map(({ images: _images, ...rest }) => rest),
					})),
				),
			);
		} catch {
			/* ignore */
		}
	}
}

export function upsertConversation(
	userId: string,
	conversation: AiChatConversation,
): AiChatConversation[] {
	const list = loadConversations(userId);
	const next = [
		{
			...conversation,
			title: conversation.title || conversationTitle(conversation.messages),
			updatedAt: conversation.updatedAt || new Date().toISOString(),
			messages: slimMessages(conversation.messages),
		},
		...list.filter((row) => row.id !== conversation.id),
	].slice(0, MAX_CONVERSATIONS);
	saveConversations(userId, next);
	return next;
}

export function deleteConversation(
	userId: string,
	conversationId: string,
): AiChatConversation[] {
	const next = loadConversations(userId).filter(
		(row) => row.id !== conversationId,
	);
	saveConversations(userId, next);
	return next;
}

export function loadActiveConversation(
	userId: string | null,
): AiChatConversation | null {
	if (!userId || typeof window === 'undefined') return null;
	try {
		const raw = localStorage.getItem(activeKey(userId));
		if (!raw) return null;
		const parsed = JSON.parse(raw) as unknown;
		return isConversation(parsed) && parsed.messages.length > 0 ? parsed : null;
	} catch {
		return null;
	}
}

export function saveActiveConversation(
	userId: string,
	conversation: AiChatConversation,
): void {
	try {
		localStorage.setItem(
			activeKey(userId),
			JSON.stringify({
				...conversation,
				messages: slimMessages(conversation.messages),
			}),
		);
	} catch {
		try {
			localStorage.setItem(
				activeKey(userId),
				JSON.stringify({
					...conversation,
					messages: slimMessages(conversation.messages).map(
						({ images: _images, ...rest }) => rest,
					),
				}),
			);
		} catch {
			/* ignore */
		}
	}
}

export function clearActiveConversation(userId: string | null): void {
	if (!userId) return;
	try {
		localStorage.removeItem(activeKey(userId));
	} catch {
		/* ignore */
	}
}
