import type { AiChatViewLink } from '@/lib/ai/viewLinks';
import type { AiUsageMeter } from '@/lib/ai/pricing';
import type { KronaThemeMode } from '@/lib/kronaTheme';

export type { AiUsageMeter };

export type AiChatRole = 'user' | 'assistant' | 'system' | 'tool';

/**
 * Side effects the server asks the client to perform alongside a chat reply
 * (e.g. a "switch to dark mode" or "take me to Projects" voice command).
 */
export type AiClientEffect =
	| { type: 'theme'; mode: KronaThemeMode | 'toggle' }
	| { type: 'navigate'; href: string };

export type AiChatMessageImage = {
	name: string;
	src: string;
};

export type AiChatMessage = {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	createdAt: string;
	/** Reference images shown on the sent user bubble. */
	images?: AiChatMessageImage[];
	/** Short labels for tools the assistant ran. */
	actions?: string[];
	/** Deep links to view created/updated entities. */
	views?: AiChatViewLink[];
	/** Client-side side effects (theme change, navigation) tied to this reply. */
	effects?: AiClientEffect[];
	/** Project choices shown after creating an unassigned task. */
	projectAssignment?: AiProjectAssignmentPrompt;
};

export type AiProjectAssignmentPrompt = {
	taskId: string;
	taskName: string;
	projects: Array<{ id: string; name: string }>;
};

export type AiChatApiMessage = {
	role: 'user' | 'assistant';
	content: string;
};

export type AiChatRequestBody = {
	messages: AiChatApiMessage[];
	preferences?: string;
	/**
	 * Talk mode / spoken reply turn — replies should be agile, conversational,
	 * and easy to speak aloud (ChatGPT Advanced Voice style).
	 */
	voiceMode?: boolean;
	/** Pinned folders and media for this turn (reference context). */
	context?: {
		/** Browser-local date, used for date-bound actions such as challenges. */
		localDate?: string;
		projectIds?: string[];
		localFolders?: Array<{
			name: string;
			files: Array<{ path: string; content: string }>;
		}>;
		media?: Array<{
			name: string;
			kind: 'image';
			/** Compressed image data URL. */
			images: string[];
		}>;
	};
};

export type AiChatResponseBody = {
	reply?: string;
	actions?: string[];
	views?: AiChatViewLink[];
	/** Client-side side effects (theme change, navigation) to apply. */
	effects?: AiClientEffect[];
	preferences?: string;
	/** Krona AI spend meter for the current month, when available. */
	usage?: AiUsageMeter;
	/** Lets the user assign a newly created task without typing project names. */
	projectAssignment?: AiProjectAssignmentPrompt;
	/** Images generated this turn (shown on the assistant bubble). */
	images?: AiChatMessageImage[];
	error?: string;
	code?: string;
};

/** Server-sent events from POST /api/ai/chat (token-by-token reply). */
export type AiChatStreamEvent =
	| { type: 'delta'; text: string }
	| ({ type: 'meta' } & Omit<AiChatResponseBody, 'error' | 'code'>)
	| { type: 'error'; error: string; code?: string }
	| { type: 'done' };
