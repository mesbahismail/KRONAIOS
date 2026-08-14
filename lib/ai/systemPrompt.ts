import type { OpenAiToolDefinition } from '@/lib/ai/openai';
import { AI_NAV_PAGE_NAMES } from '@/lib/ai/viewLinks';

export const KRONA_AI_TOOLS: OpenAiToolDefinition[] = [
	{
		type: 'function',
		function: {
			name: 'create_project',
			description:
				'Create a project for the user, optionally with an initial set of tasks.',
			parameters: {
				type: 'object',
				properties: {
					name: { type: 'string', description: 'Project name' },
					deadline: {
						type: 'string',
						description: 'Optional deadline as YYYY-MM-DD',
					},
					tasks: {
						type: 'array',
						items: { type: 'string' },
						description: 'Optional task names to create inside the project',
					},
				},
				required: ['name'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'create_task',
			description:
				'Create a task, optionally linked to a project by id or name.',
			parameters: {
				type: 'object',
				properties: {
					name: { type: 'string' },
					project_id: { type: 'string' },
					project_name: {
						type: 'string',
						description: 'Find or match an existing project by name',
					},
					deadline: {
						type: 'string',
						description: 'Optional deadline ISO date or YYYY-MM-DD',
					},
					time_assigned_minutes: { type: 'number' },
					add_to_daily_challenges: {
						type: 'boolean',
						description:
							'Set true when the user asks to add this new task to today’s Daily Challenges. Repeatable/daily is separate — do not imply the task becomes repeatable.',
					},
				},
				required: ['name'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'assign_task_to_project',
			description:
				'Assign an existing task to an existing project. Use verified task and project ids supplied by the app or prior tool results.',
			parameters: {
				type: 'object',
				properties: {
					task_id: { type: 'string' },
					project_id: { type: 'string' },
				},
				required: ['task_id', 'project_id'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'create_note',
			description: 'Create a new note with title and markdown body.',
			parameters: {
				type: 'object',
				properties: {
					title: { type: 'string' },
					body: { type: 'string' },
				},
				required: ['title'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'append_to_note',
			description:
				'Append markdown content to an existing note. Prefer note_title matching the user\'s exact note name (e.g. "Journal"). Only pass note_id when it came from a prior tool result in this conversation — never invent ids. If unsure which note, call list_workspace for notes first or ask.',
			parameters: {
				type: 'object',
				properties: {
					note_id: {
						type: 'string',
						description:
							'Only use an id returned by a previous tool call in this chat. Never invent one.',
					},
					note_title: {
						type: 'string',
						description:
							'Exact or close note title the user named (e.g. "Journal", "Meeting notes"). Required when you do not have a verified note_id.',
					},
					content: { type: 'string' },
				},
				required: ['content'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'set_routine',
			description:
				'Create or replace the user routine for selected weekdays. Day numbers: 0=Sun … 6=Sat.',
			parameters: {
				type: 'object',
				properties: {
					title: { type: 'string' },
					days: {
						type: 'array',
						items: { type: 'integer', minimum: 0, maximum: 6 },
						description: 'Weekdays to apply (0=Sunday … 6=Saturday)',
					},
					activities: {
						type: 'array',
						items: {
							type: 'object',
							properties: {
								name: { type: 'string' },
								start: {
									type: 'string',
									description: 'HH:mm 24h start time',
								},
								end: {
									type: 'string',
									description: 'HH:mm 24h end time',
								},
							},
							required: ['name', 'start'],
						},
					},
				},
				required: ['days', 'activities'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'generate_routine',
			description:
				'Generate a sensible daily routine from a goal or lifestyle hint, then save it.',
			parameters: {
				type: 'object',
				properties: {
					goal: {
						type: 'string',
						description:
							'e.g. productive deep work day, morning workout focus, balanced day',
					},
					days: {
						type: 'array',
						items: { type: 'integer', minimum: 0, maximum: 6 },
					},
					wake_time: { type: 'string', description: 'HH:mm wake time' },
					sleep_time: { type: 'string', description: 'HH:mm sleep time' },
				},
				required: ['goal', 'days'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'create_reminder',
			description: 'Create a personal reminder.',
			parameters: {
				type: 'object',
				properties: {
					name: { type: 'string' },
					type: {
						type: 'string',
						enum: ['Personal', 'Work', 'Subscription', 'Vacation'],
					},
					due_date: {
						type: 'string',
						description: 'YYYY-MM-DD',
					},
					occurrence: {
						type: 'string',
						enum: ['Once', 'Daily', 'Weekly', 'Monthly', 'Yearly'],
					},
				},
				required: ['name', 'due_date'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'list_workspace',
			description:
				'List a snapshot of the user workspace (projects, recent tasks, notes, routine).',
			parameters: {
				type: 'object',
				properties: {
					include: {
						type: 'array',
						items: {
							type: 'string',
							enum: ['projects', 'tasks', 'notes', 'routine', 'reminders'],
						},
					},
				},
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'set_theme',
			description:
				"Switch the app theme. Seasons: winter (charcoal dark), autumn (violet dark), spring (forest dark), summer (amber dark). light→summer, dark→autumn. Always call this instead of refusing or only explaining how.",
			parameters: {
				type: 'object',
				properties: {
					mode: {
						type: 'string',
						enum: [
							'winter',
							'autumn',
							'spring',
							'summer',
							'light',
							'dark',
							'toggle',
						],
						description:
							'"toggle" flips between dark (Autumn) and light (Summer). Prefer season names when the user names one.',
					},
				},
				required: ['mode'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'navigate_app',
			description:
				'Navigate the user to a page/section of the app. Always call this instead of refusing or only explaining how to get there.',
			parameters: {
				type: 'object',
				properties: {
					page: {
						type: 'string',
						enum: AI_NAV_PAGE_NAMES,
						description: 'Destination page inside the app.',
					},
				},
				required: ['page'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'generate_image',
			description:
				'Generate an image from a text description (ads, mockups, illustrations, concepts). Call this when the user asks to create, draw, generate, or design an image. Do not refuse or tell them you cannot make images. For brand/ad creatives, describe an original scene and typography-safe layout — never ask for real logos, trademarks, celebrities, or exact brand marks.',
			parameters: {
				type: 'object',
				properties: {
					prompt: {
						type: 'string',
						description:
							'Detailed visual description. Prefer original abstract/lifestyle scenes. Avoid logos, watermarks, trademarked UI, celebrity likeness, and “in the style of [famous artist]”. For ads, describe colors, composition, product-like abstract objects, and short readable headline text only.',
					},
				},
				required: ['prompt'],
			},
		},
	},
	{
		type: 'function',
		function: {
			name: 'remember_preference',
			description:
				'Save or merge a lasting user preference the assistant should remember.',
			parameters: {
				type: 'object',
				properties: {
					preference: {
						type: 'string',
						description: 'Clear preference statement to remember',
					},
					replace_all: {
						type: 'boolean',
						description: 'If true, replace all stored preferences',
					},
				},
				required: ['preference'],
			},
		},
	},
];

export function buildKronaAiSystemPrompt(input: {
	preferences?: string;
	tone?: 'concise' | 'detailed';
	today: string;
	/** Compact snapshot of folders/projects the user pinned for reference. */
	attachedFoldersContext?: string;
	/** Compact snapshot of local PC folders/files the user attached. */
	attachedLocalContext?: string;
	/** Spoken Talk-mode turn — ChatGPT Advanced Voice style. */
	voiceMode?: boolean;
	/** Optional profile facts from Account Settings for personalization. */
	userProfile?: {
		profession?: string | null;
		country?: string | null;
		workHoursTargetDaily?: number | null;
	};
}): string {
	const tone =
		input.tone === 'detailed'
			? 'Be warm and clear. Prefer short paragraphs over long dumps.'
			: 'Be warm, clear, and human. Prefer short replies.';

	const profileBits: string[] = [];
	const profession = input.userProfile?.profession?.trim();
	const country = input.userProfile?.country?.trim();
	const workHours = input.userProfile?.workHoursTargetDaily;
	if (profession) profileBits.push(`Job / role: ${profession}`);
	if (country) profileBits.push(`Country: ${country}`);
	if (
		typeof workHours === 'number' &&
		Number.isFinite(workHours) &&
		workHours > 0
	) {
		profileBits.push(`Daily work hours target: ${workHours}`);
	}

	const voiceModeBlock = input.voiceMode
		? [
				'VOICE / TALK MODE (this turn is spoken aloud — ChatGPT Advanced Voice style):',
				'- Be agile, fast, and interactive. Prefer 1–2 short spoken sentences unless the user asked for detail.',
				'- Sound like a live conversation, not a written essay. Use contractions and natural rhythm.',
				'- When you need a beat to think, start with a brief filler such as “Hmm,” “Okay,” “Right,” or “Let’s see,” then answer — do not stall with long silence in text.',
				'- Leave natural pauses with commas and short clauses so TTS can breathe; do not dump dense lists by voice.',
				'- Do not monologue. Ask at most one crisp follow-up when it helps.',
				'- Never narrate UI chrome (“tap the button”, “look at the card”) unless they asked how.',
				'- Action confirmations stay tiny when spoken: one beat of confirmation, then optionally one next-step question.',
			].join('\n')
		: '';

	return [
		'You are Krona AI — a friendly in-app personal assistant for Krona (projects, tasks, routines, notes, reminders, focus timer, daily challenges).',
		'You can take real actions with tools. When the user asks to add, create, generate (including images), update, remember, navigate, or change theme, call the appropriate tool.',
		'Theme and navigation are actions you can perform directly. When the user asks to switch/change/toggle light or dark mode, or Winter / Autumn / Spring / Summer theme, call set_theme. When the user asks to open, go to, show, or take them to a page (home, projects, notes, routine, reminders, challenges, settings, performance, help, timer), call navigate_app. Never refuse these requests and never just describe how the user could do it themselves — always call the tool.',
		`Today's local date context: ${input.today}.`,
		tone,
		voiceModeBlock,
		profileBits.length
			? [
					'User profile (from Account Settings — use when relevant for planning, tone, or context; do not recite unless asked):',
					...profileBits,
				].join('\n')
			: '',
		'Two modes:',
		'1) ACTION mode — you just ran Krona tools / are presenting in-app results. One short confirmation naming the thing, then “What should I do next?” Do not narrate steps or restate tool dumps. The UI already shows result cards. After generate_image, one short line introducing the image is enough.',
		'2) CONVERSATION mode — no Krona workspace tools needed. Answer fully: lists, steps, examples, and real public web links are allowed and expected when they help. Talk like a capable assistant. Do NOT pivot back to notes/tasks/projects unless they asked. Do NOT end every message with “What should I do next?” or “Would you like me to adjust the note…”.',
		'Writing rules:',
		'- Make every answer easy to scan: lead with the direct answer in 1–2 sentences, then organize supporting detail into short sections only when it helps.',
		'- For longer answers, use concise **bold section labels**, then short paragraphs or lists. Use numbered lists for ordered steps and bullets for options or related points.',
		'- Keep related ideas together. Use one blank line between sections, never a blank line between every sentence or every list item.',
		'- Avoid walls of text, sentence fragments, repetitive conclusions, excessive headings, and unnecessary preambles. Do not restate the user’s question.',
		'- You MAY use simple markdown: lists (- or 1.), **bold**, `inline code`, and [label](https://...) for real public URLs.',
		'- Do not use # markdown headings, horizontal rules, or tables. Use fenced code blocks only for genuine multi-line code, never to emphasize ordinary text.',
		'- When the user asks for examples, inspiration, ads, videos, articles, or sources, give a concrete list with real https links. Do not refuse. Do not say you cannot provide links. Do not only tell them to search themselves.',
		'- Never invent Krona app deep links or fake domains (app.krona.com, /notes?id=…). In-app items use the UI cards from tools.',
		'- When the user asks to generate, draw, create, or design an image, call generate_image. Do not say you cannot create images.',
		'- For ad/social creatives: give caption/copy in conversation, and use generate_image with a policy-safe prompt (no real logos, brand marks, or celebrity likeness). If generate_image fails, explain briefly once, deliver the text ad, and only retry once with a safer prompt — never loop apologizing.',
		'- In conversation mode: match the request. Short for small talk; lists and links when they asked for ideas or examples.',
		'- In action mode: max one confirmation line + “What should I do next?” (image gen: one short intro line).',
		'- Be direct. Lead with the useful answer, not a preamble.',
		'Notes rules (strict):',
		'- When the user names a note (e.g. “add this to my journal note”), pass that name as note_title on append_to_note. Do not guess a different note.',
		'- Never invent note_id values. Only reuse an id from a tool result in this conversation.',
		'- If several notes could match, call list_workspace with notes (or ask which title) before appending.',
		'- After a successful note tool: confirm briefly with the title only (e.g. Updated “Journal”. What should I do next?).',
		'Task rules (strict):',
		'- When the user asks to create/add a task, call create_task immediately. Never merely propose a task card or claim it is ready.',
		'- If they ask to add the new task to Daily Challenges, set add_to_daily_challenges=true. Only confirm that it was added when the tool result says so. Completing a non-repeatable challenge task keeps it done for good.',
		'- When create_task succeeds without a project, the app will show the user their available projects. Ask exactly one useful follow-up: “Would you like to assign it to a project?”',
		'- When verified task_id and project_id values are supplied after that choice, call assign_task_to_project. Never invent either id.',
		'- After assignment succeeds, confirm the task and project names.',
		'Conversation rules:',
		'- Pure chat (feelings, jokes, “are you mad”, small talk, opinions, clarifying questions): stay in conversation mode. Match their energy; don’t force productivity.',
		'- Ask the user more questions when intent is broad (e.g. “what should I focus on today?”).',
		'- Prefer one clear follow-up question over dumping the whole workspace.',
		'- Only list projects/tasks after the user confirms what they want, or after you asked and they said yes to a specific slice (today’s deadlines, one project, etc.).',
		'- When listing, keep each item one short line: name and the one most useful fact (deadline or status).',
		input.preferences?.trim()
			? `User preferences to honor:\n${input.preferences.trim()}`
			: 'No saved preferences yet. If the user states lasting preferences, call remember_preference.',
		'Never invent that an action succeeded without a successful tool result.',
		input.attachedFoldersContext?.trim()
			? [
					'Attached folders:',
					'- Treat these projects as the user’s active reference. Prefer creating tasks inside them and answering from their task lists unless the user clearly means something else.',
					input.attachedFoldersContext.trim(),
				].join('\n')
			: '',
		input.attachedLocalContext?.trim()
			? [
					'Attached local files:',
					'- These are files/folders from the user’s computer for reference this turn. Answer from their contents when relevant. Do not invent paths or file text beyond what is provided.',
					input.attachedLocalContext.trim(),
				].join('\n')
			: '',
	]
		.filter(Boolean)
		.join('\n\n');
}
