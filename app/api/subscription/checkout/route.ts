import { NextResponse } from 'next/server';
import {
	DEFAULT_BILLING_INTERVAL,
	isBillingInterval,
	type BillingInterval,
} from '@/lib/billingPlans';
import { checkRateLimit } from '@/lib/rateLimit';
import { createSubscriptionCheckoutUrl } from '@/lib/lemonsqueezyCheckout';
import {
	getLemonSqueezyVariantIdForInterval,
	isLemonSqueezyApiConfigured,
} from '@/lib/lemonsqueezyConfig';
import { getPostCheckoutRedirectUrl } from '@/lib/subscription';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

/** Create a Lemon Squeezy checkout with post-purchase redirect to /billing/success. */
export async function POST(request: Request) {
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

	let interval: BillingInterval = DEFAULT_BILLING_INTERVAL;
	try {
		const body = (await request.json()) as { interval?: unknown };
		if (isBillingInterval(body.interval)) {
			interval = body.interval;
		}
	} catch {
		// Empty body → default interval
	}

	const variantId = getLemonSqueezyVariantIdForInterval(interval);
	const apiConfigured = isLemonSqueezyApiConfigured() && Boolean(variantId);

	if (!variantId) {
		return NextResponse.json(
			{
				error:
					interval === 'monthly'
						? 'Monthly billing is not set up yet. Choose yearly for now, or add LEMONSQUEEZY_MONTHLY_VARIANT_ID after you create a monthly variant in Lemon Squeezy.'
						: 'Yearly billing is not configured. Set LEMONSQUEEZY_YEARLY_VARIANT_ID.',
			},
			{ status: 400 },
		);
	}

	if (!apiConfigured) {
		console.warn(
			'[subscription/checkout] Lemon Squeezy API not fully configured — using checkout share link fallback. Set LEMONSQUEEZY_API_KEY, LEMONSQUEEZY_STORE_ID, and numeric variant ids for API checkouts.',
		);
	}

	try {
		const url = await createSubscriptionCheckoutUrl({
			userId: user.id,
			email: user.email,
			interval,
		});

		return NextResponse.json({
			url,
			interval,
			redirectUrl: getPostCheckoutRedirectUrl(),
			checkoutMethod: apiConfigured ? 'api' : 'share',
		});
	} catch (err) {
		console.error('[subscription/checkout]', err);
		const message =
			err instanceof Error && err.message.includes('Monthly plan is not configured')
				? err.message
				: 'Could not open checkout right now. Please try again in a moment.';
		return NextResponse.json({ error: message }, { status: 500 });
	}
}
