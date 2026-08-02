import type { AiChatViewLink } from '@/lib/ai/viewLinks';

export type AiChatRole = 'user' | 'assistant' | 'system' | 'tool';

export type AiChatMessage = {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	createdAt: string;
	/** Short labels for tools the assistant ran. */
	actions?: string[];
	/** Deep links to view created/updated entities. */
	views?: AiChatViewLink[];
};

export type AiChatApiMessage = {
	role: 'user' | 'assistant';
	content: string;
};

export type AiChatRequestBody = {
	messages: AiChatApiMessage[];
	preferences?: string;
};

export type AiChatResponseBody = {
	reply?: string;
	actions?: string[];
	views?: AiChatViewLink[];
	preferences?: string;
	error?: string;
	code?: string;
};
