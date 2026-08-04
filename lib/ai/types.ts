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

export type AiChatMessage = {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	createdAt: string;
	/** Short labels for tools the assistant ran. */
	actions?: string[];
	/** Deep links to view created/updated entities. */
	views?: AiChatViewLink[];
	/** Client-side side effects (theme change, navigation) tied to this reply. */
	effects?: AiClientEffect[];
};

export type AiChatApiMessage = {
	role: 'user' | 'assistant';
	content: string;
};

export type AiChatRequestBody = {
	messages: AiChatApiMessage[];
	preferences?: string;
	/** Pinned project folders / local PC folders for this turn (reference context). */
	context?: {
		projectIds?: string[];
		localFolders?: Array<{
			name: string;
			files: Array<{ path: string; content: string }>;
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
	error?: string;
	code?: string;
};
