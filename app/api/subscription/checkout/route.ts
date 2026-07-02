import { NextResponse } from 'next/server';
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

	if (!isLemonSqueezyApiConfigured() || !getLemonSqueezyApiVariantId()) {
		return NextResponse.json(
			{
				error:
					'Checkout is not configured. Set LEMONSQUEEZY_API_KEY, LEMONSQUEEZY_STORE_ID, and LEMONSQUEEZY_VARIANT_ID on the server.',
			},
			{ status: 503 },
		);
	}

	try {
		const url = await createSubscriptionCheckoutUrl({
			userId: user.id,
			email: user.email,
			requireApi: true,
		});

		return NextResponse.json({
			url,
			redirectUrl: getPostCheckoutRedirectUrl(),
		});
	} catch (err) {
		console.error('[subscription/checkout]', err);
		return NextResponse.json(
			{ error: 'Failed to create checkout session.' },
			{ status: 500 },
		);
	}
}
