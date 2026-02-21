import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
	try {
		const { email, name } = await request.json();

		// Validate input
		if (!email || !name) {
			return NextResponse.json(
				{ error: 'Email and name are required' },
				{ status: 400 },
			);
		}

		const apiKey = process.env.MAILERLITE_API_KEY;
		const groupId = process.env.MAILERLITE_GROUP_ID;

		if (!apiKey) {
			console.error('MailerLite API key is not configured');
			return NextResponse.json(
				{ error: 'Server configuration error' },
				{ status: 500 },
			);
		}

		// Prepare the request body
		const requestBody: {
			email: string;
			fields: { name: string };
			groups?: string[];
		} = {
			email: email,
			fields: {
				name: name,
			},
		};

		// Only add groups if groupId is defined and is a valid number
		if (groupId) {
			requestBody.groups = [String(groupId)];
		}

		// Add subscriber to MailerLite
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
			// Handle duplicate email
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
