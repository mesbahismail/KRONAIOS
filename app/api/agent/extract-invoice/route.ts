import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

type ExtractResponse = {
	isInvoice: boolean;
	vendor: string | null;
	totalAmount: number | null;
	dueDate: string | null;
	category: string | null;
	occurrence: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
	confidence: number;
	message: string;
};

const systemPrompt =
	'You are an invoice detector and extractor. Determine if the image is an invoice or bill. Return strict JSON only.';

const schema = {
	type: 'object',
	additionalProperties: false,
	properties: {
		isInvoice: { type: 'boolean' },
		vendor: { type: ['string', 'null'] },
		totalAmount: { type: ['number', 'null'] },
		dueDate: { type: ['string', 'null'] },
		category: { type: ['string', 'null'] },
		occurrence: {
			type: 'string',
			enum: ['none', 'daily', 'weekly', 'monthly', 'yearly', 'custom'],
		},
		confidence: { type: 'number' },
		message: { type: 'string' },
	},
	required: [
		'isInvoice',
		'vendor',
		'totalAmount',
		'dueDate',
		'category',
		'occurrence',
		'confidence',
		'message',
	],
};

type OpenAIOutputChunk = { type?: string; text?: string };
type OpenAIPayload = {
	output_text?: string;
	output?: { content?: OpenAIOutputChunk[] }[];
};

function parseOpenAIJson(payload: OpenAIPayload): ExtractResponse | null {
	const direct = payload.output_text;
	if (typeof direct === 'string') {
		try {
			return JSON.parse(direct) as ExtractResponse;
		} catch {}
	}
	const chunks = payload.output?.[0]?.content;
	if (Array.isArray(chunks)) {
		const textChunk = chunks.find((c) => c?.type === 'output_text');
		if (typeof textChunk?.text === 'string') {
			try {
				return JSON.parse(textChunk.text) as ExtractResponse;
			} catch {}
		}
	}
	return null;
}

export async function POST(req: Request) {
	const formData = await req.formData();
	const file = formData.get('file');

	if (!(file instanceof File)) {
		return NextResponse.json({ error: 'Image is required.' }, { status: 400 });
	}

	if (!file.type.startsWith('image/')) {
		return NextResponse.json(
			{ error: 'Only image uploads are supported.' },
			{ status: 400 },
		);
	}

	const key = process.env.OPENAI_API_KEY;
	if (!key) {
		return NextResponse.json(
			{
				error:
					'OPENAI_API_KEY is missing. Add it to enable invoice image detection.',
			},
			{ status: 500 },
		);
	}

	try {
		const bytes = Buffer.from(await file.arrayBuffer());
		const b64 = bytes.toString('base64');
		const imageUrl = `data:${file.type};base64,${b64}`;

		const response = await fetch('https://api.openai.com/v1/responses', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${key}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				model: 'gpt-4.1-mini',
				input: [
					{
						role: 'system',
						content: [{ type: 'input_text', text: systemPrompt }],
					},
					{
						role: 'user',
						content: [
							{
								type: 'input_text',
								text: 'Analyze this image. If this is not an invoice, set isInvoice=false and explain briefly. If it is, extract vendor, total amount, due date (YYYY-MM-DD if possible), and likely category.',
							},
							{ type: 'input_image', image_url: imageUrl },
						],
					},
				],
				text: {
					format: {
						type: 'json_schema',
						name: 'invoice_extract',
						schema,
						strict: true,
					},
				},
			}),
		});

		if (!response.ok) {
			const err = await response.text();
			return NextResponse.json(
				{ error: `Vision request failed: ${err}` },
				{ status: 502 },
			);
		}

		const payload = await response.json();
		const parsed = parseOpenAIJson(payload);
		if (!parsed) {
			return NextResponse.json(
				{ error: 'Could not parse extraction response.' },
				{ status: 500 },
			);
		}

		return NextResponse.json(parsed);
	} catch {
		return NextResponse.json(
			{ error: 'Unexpected error while processing image.' },
			{ status: 500 },
		);
	}
}
