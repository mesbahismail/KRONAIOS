import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rateLimit';
import { createSubscriptionCheckoutUrl } from '@/lib/lemonsqueezyCheckout';
import {
	getLemonSqueezyApiVariantId,
	isLemonSqueezyApiConfigured,
} from '@/lib/lemonsqueezyConfig';
import { getPostCheckoutRedirectUrl } from '@/lib/subscription';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

/** Create a Lemon Squeezy checkout with post-purchase redirect to /billing/success. */
export async function POST() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const rate = checkRateLimit(`checkout:${user.id}`, {
		limit: 20,
		windowMs: 60 * 60 * 1000,
	});
	if (!rate.allowed) {
		return NextResponse.json(
			{ error: 'Too many checkout attempts. Please try again later.' },
			{ status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
		);
	}

	const apiConfigured =
		isLemonSqueezyApiConfigured() && Boolean(getLemonSqueezyApiVariantId());

	if (!apiConfigured) {
		console.warn(
			'[subscription/checkout] Lemon Squeezy API not fully configured — using checkout share link fallback. Set LEMONSQUEEZY_API_KEY, LEMONSQUEEZY_STORE_ID, and numeric LEMONSQUEEZY_VARIANT_ID for API checkouts.',
		);
	}

	try {
		const url = await createSubscriptionCheckoutUrl({
			userId: user.id,
			email: user.email,
		});

		return NextResponse.json({
			url,
			redirectUrl: getPostCheckoutRedirectUrl(),
			checkoutMethod: apiConfigured ? 'api' : 'share',
		});
	} catch (err) {
		console.error('[subscription/checkout]', err);
		return NextResponse.json(
			{
				error:
					'Could not open checkout right now. Please try again in a moment.',
			},
			{ status: 500 },
		);
	}
}
