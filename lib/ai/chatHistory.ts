import type { AiChatMessage } from '@/lib/ai/types';
import { supabase } from '@/lib/supabaseClient';

export type AiChatConversation = {
	id: string;
	createdAt: string;
	updatedAt: string;
	title: string;
	messages: AiChatMessage[];
};

type AiChatConversationRow = {
	id: string;
	title: string;
	messages: unknown;
	created_at: string;
	updated_at: string;
};

const HISTORY_KEY_PREFIX = 'krona:ai-chat-conversations:';
const ACTIVE_KEY_PREFIX = 'krona:ai-chat-active:';
const DELETED_KEY_PREFIX = 'krona:ai-chat-deleted:';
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

function deletedKey(userId: string): string {
	return `${DELETED_KEY_PREFIX}${userId}`;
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

function normalizeConversation(conversation: AiChatConversation): AiChatConversation {
	return {
		...conversation,
		title: (conversation.title || conversationTitle(conversation.messages)).slice(
			0,
			120,
		),
		updatedAt: conversation.updatedAt || new Date().toISOString(),
		messages: slimMessages(conversation.messages),
	};
}

function rowToConversation(row: AiChatConversationRow): AiChatConversation | null {
	const messages = Array.isArray(row.messages) ? row.messages : [];
	const conversation: AiChatConversation = {
		id: row.id,
		title: row.title || 'New chat',
		createdAt: row.created_at,
		updatedAt: row.updated_at,
		messages: messages as AiChatMessage[],
	};
	return isConversation(conversation) ? normalizeConversation(conversation) : null;
}

function sortByUpdatedDesc(list: AiChatConversation[]): AiChatConversation[] {
	return [...list].sort(
		(a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
	);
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
					key.startsWith(ACTIVE_KEY_PREFIX) ||
					key.startsWith(DELETED_KEY_PREFIX))
			) {
				keys.push(key);
			}
		}
		for (const key of keys) localStorage.removeItem(key);
	} catch {
		/* ignore */
	}
}

function loadDeletedConversationIds(userId: string): Set<string> {
	if (typeof window === 'undefined') return new Set();
	try {
		const raw = localStorage.getItem(deletedKey(userId));
		if (!raw) return new Set();
		const parsed = JSON.parse(raw) as unknown;
		if (!Array.isArray(parsed)) return new Set();
		return new Set(
			parsed.filter((id): id is string => typeof id === 'string' && id.length > 0),
		);
	} catch {
		return new Set();
	}
}

function saveDeletedConversationIds(userId: string, ids: Set<string>): void {
	try {
		if (ids.size === 0) {
			localStorage.removeItem(deletedKey(userId));
			return;
		}
		localStorage.setItem(deletedKey(userId), JSON.stringify([...ids]));
	} catch {
		/* ignore */
	}
}

function markConversationDeletedLocally(
	userId: string,
	conversationId: string,
): void {
	const ids = loadDeletedConversationIds(userId);
	ids.add(conversationId);
	saveDeletedConversationIds(userId, ids);
}

function clearConversationDeletedLocally(
	userId: string,
	conversationId: string,
): void {
	const ids = loadDeletedConversationIds(userId);
	if (!ids.delete(conversationId)) return;
	saveDeletedConversationIds(userId, ids);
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

/** Local cache — used for instant UI and offline fallback. */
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
	const trimmed = conversations.slice(0, MAX_CONVERSATIONS).map(normalizeConversation);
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
	/* Saving again means the user wants this chat — drop any delete tombstone. */
	clearConversationDeletedLocally(userId, conversation.id);
	const list = loadConversations(userId);
	const next = sortByUpdatedDesc([
		normalizeConversation(conversation),
		...list.filter((row) => row.id !== conversation.id),
	]).slice(0, MAX_CONVERSATIONS);
	saveConversations(userId, next);
	return next;
}

export function deleteConversation(
	userId: string,
	conversationId: string,
): AiChatConversation[] {
	markConversationDeletedLocally(userId, conversationId);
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
			JSON.stringify(normalizeConversation(conversation)),
		);
	} catch {
		try {
			localStorage.setItem(
				activeKey(userId),
				JSON.stringify({
					...normalizeConversation(conversation),
					messages: conversation.messages.map(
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

/** Persist one conversation to Supabase (iOS/web shared source of truth). */
export async function persistConversationRemote(
	userId: string,
	conversation: AiChatConversation,
): Promise<void> {
	if (loadDeletedConversationIds(userId).has(conversation.id)) {
		return;
	}
	const normalized = normalizeConversation(conversation);
	const { error } = await supabase.from('ai_chat_conversations').upsert(
		{
			user_id: userId,
			id: normalized.id.slice(0, 80),
			title: normalized.title.slice(0, 120),
			messages: normalized.messages,
			created_at: normalized.createdAt,
			updated_at: normalized.updatedAt,
		},
		{ onConflict: 'user_id,id' },
	);
	if (error) {
		console.warn('[ai-chat] persist remote failed:', error.message);
	}
}

export async function deleteConversationRemote(
	userId: string,
	conversationId: string,
): Promise<boolean> {
	const { error } = await supabase
		.from('ai_chat_conversations')
		.delete()
		.eq('user_id', userId)
		.eq('id', conversationId);
	if (error) {
		console.warn('[ai-chat] delete remote failed:', error.message);
		return false;
	}
	clearConversationDeletedLocally(userId, conversationId);
	return true;
}

/**
 * Merge remote rows with the current local cache. `deletedIds` are conversations
 * removed locally while a hydrate was in flight — they must not be resurrected
 * from a stale remote snapshot.
 */
function mergeRemoteAndLocal(
	remote: AiChatConversation[],
	local: AiChatConversation[],
	deletedIds: Set<string>,
): AiChatConversation[] {
	const byId = new Map<string, AiChatConversation>();
	for (const row of remote) {
		if (deletedIds.has(row.id)) continue;
		byId.set(row.id, normalizeConversation(row));
	}
	for (const row of local) {
		const existing = byId.get(row.id);
		if (
			!existing ||
			Date.parse(row.updatedAt) >= Date.parse(existing.updatedAt)
		) {
			byId.set(row.id, normalizeConversation(row));
		}
	}
	return sortByUpdatedDesc([...byId.values()]).slice(0, MAX_CONVERSATIONS);
}

function deletedWhileHydrating(
	localAtStart: AiChatConversation[],
	localNow: AiChatConversation[],
): Set<string> {
	const nowIds = new Set(localNow.map((row) => row.id));
	return new Set(
		localAtStart.map((row) => row.id).filter((id) => !nowIds.has(id)),
	);
}

/**
 * Merge local cache with Supabase, upload any newer/local-only rows, and
 * return the shared list. Falls back to local cache if the table is missing
 * or the network fails.
 *
 * Re-reads localStorage after every await so archives, deletes, or new messages
 * that landed while the network request was in flight are not wiped.
 */
export async function hydrateConversationsFromCloud(
	userId: string,
): Promise<AiChatConversation[]> {
	const localAtStart = loadConversations(userId);
	const { data, error } = await supabase
		.from('ai_chat_conversations')
		.select('id, title, messages, created_at, updated_at')
		.eq('user_id', userId)
		.order('updated_at', { ascending: false })
		.limit(MAX_CONVERSATIONS);

	if (error) {
		if (
			!error.message.includes('schema cache') &&
			error.code !== '42P01' &&
			error.code !== 'PGRST205'
		) {
			console.warn('[ai-chat] hydrate remote failed:', error.message);
		}
		return loadConversations(userId);
	}

	const remote = (data as AiChatConversationRow[] | null ?? [])
		.map(rowToConversation)
		.filter((row): row is AiChatConversation => Boolean(row));

	const tombstones = loadDeletedConversationIds(userId);
	if (tombstones.size > 0) {
		await Promise.all(
			[...tombstones].map((id) => deleteConversationRemote(userId, id)),
		);
	}

	const reconcile = () => {
		const localNow = loadConversations(userId);
		const deletedIds = new Set([
			...deletedWhileHydrating(localAtStart, localNow),
			...loadDeletedConversationIds(userId),
		]);
		return mergeRemoteAndLocal(remote, localNow, deletedIds);
	};

	let merged = reconcile();
	saveConversations(userId, merged);

	const liveTombstones = loadDeletedConversationIds(userId);
	const remoteById = new Map(remote.map((row) => [row.id, row]));
	await Promise.all(
		merged.map(async (conversation) => {
			if (liveTombstones.has(conversation.id)) return;
			const remoteRow = remoteById.get(conversation.id);
			if (
				!remoteRow ||
				Date.parse(conversation.updatedAt) > Date.parse(remoteRow.updatedAt)
			) {
				await persistConversationRemote(userId, conversation);
			}
		}),
	);

	/* Persist awaits can race with local edits — reconcile once more before return. */
	merged = reconcile();
	saveConversations(userId, merged);
	return merged;
}
