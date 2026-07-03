import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
	const ip = clientIpFromRequest(request);
	const rate = checkRateLimit(`waitlist:${ip}`, {
		limit: 10,
		windowMs: 60 * 60 * 1000,
	});
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many requests. Please try again later.' },
			{
				status: 429,
				headers: { 'Retry-After': String(rate.retryAfterSec) },
			},
		);
	}

	try {
		const { email, name } = await request.json();

		if (!email || !name) {
			return NextResponse.json(
				{ error: 'Email and name are required' },
				{ status: 400 },
			);
		}

		const normalizedEmail =
			typeof email === 'string' ? email.trim().toLowerCase() : '';
		const normalizedName = typeof name === 'string' ? name.trim() : '';

		if (!EMAIL_RE.test(normalizedEmail) || normalizedEmail.length > 254) {
			return NextResponse.json(
				{ error: 'Invalid email address' },
				{ status: 400 },
			);
		}

		if (!normalizedName || normalizedName.length > 120) {
			return NextResponse.json(
				{ error: 'Invalid name' },
				{ status: 400 },
			);
		}

		const apiKey = process.env.MAILERLITE_API_KEY;
		const groupId = process.env.MAILERLITE_GROUP_ID;

		if (!apiKey) {
			return NextResponse.json({ error: 'Not found' }, { status: 404 });
		}

		const requestBody: {
			email: string;
			fields: { name: string };
			groups?: string[];
		} = {
			email: normalizedEmail,
			fields: {
				name: normalizedName,
			},
		};

		if (groupId) {
			requestBody.groups = [String(groupId)];
		}

		const response = await fetch(
			'https://connect.mailerlite.com/api/subscribers',
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${apiKey}`,
					Accept: 'application/json',
				},
				body: JSON.stringify(requestBody),
			},
		);

		const data = await response.json();

		if (!response.ok) {
			if (data.message && data.message.includes('already exists')) {
				return NextResponse.json(
					{ error: 'This email is already on the waitlist!' },
					{ status: 409 },
				);
			}

			console.error('MailerLite API error:', data);
			return NextResponse.json(
				{ error: 'Failed to subscribe. Please try again.' },
				{ status: response.status },
			);
		}

		return NextResponse.json(
			{ success: true, message: 'Successfully subscribed!' },
			{ status: 200 },
		);
	} catch (error) {
		console.error('Subscription error:', error);
		return NextResponse.json(
			{ error: 'An unexpected error occurred. Please try again.' },
			{ status: 500 },
		);
	}
}
