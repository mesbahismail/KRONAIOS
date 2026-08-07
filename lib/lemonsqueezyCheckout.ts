import { createCheckout } from '@lemonsqueezy/lemonsqueezy.js';
import {
	DEFAULT_BILLING_INTERVAL,
	type BillingInterval,
} from '@/lib/billingPlans';
import {
	getAppOrigin,
	getLemonSqueezyVariantIdForInterval,
	isLemonSqueezyApiConfigured,
	lemonSqueezyVariantIdLooksLikeBuySlug,
} from '@/lib/lemonsqueezyConfig';
import { ensureLemonSqueezySdk, requireLemonSqueezyStoreId } from '@/lib/lemonsqueezyServer';
import { buildCheckoutUrl, getPostCheckoutRedirectUrl } from '@/lib/subscription';

export async function createSubscriptionCheckoutUrl(options: {
	userId: string;
	email?: string | null;
	interval?: BillingInterval;
	/** When true, never fall back to static share links (required for redirect_url). */
	requireApi?: boolean;
}): Promise<string> {
	const interval = options.interval ?? DEFAULT_BILLING_INTERVAL;
	const appOrigin = getAppOrigin();
	const redirectUrl = getPostCheckoutRedirectUrl(appOrigin);

	if (!isLemonSqueezyApiConfigured() || !ensureLemonSqueezySdk()) {
		if (options.requireApi) {
			throw new Error('Lemon Squeezy API is not configured');
		}
		console.warn(
			'[lemonsqueezy] API not configured — static share links cannot set redirect_url; use Checkouts API.',
		);
		return buildCheckoutUrl({ ...options, appOrigin });
	}

	const variantId = getLemonSqueezyVariantIdForInterval(interval);
	if (!variantId) {
		if (interval === 'monthly') {
				throw new Error(
					'Monthly plan is not configured. Set LEMONSQUEEZY_MONTHLY_VARIANT_ID to your Lemon Squeezy monthly variant id.',
				);
		}
		if (options.requireApi) {
			throw new Error('LEMONSQUEEZY_YEARLY_VARIANT_ID must be the numeric API variant id');
		}
		if (lemonSqueezyVariantIdLooksLikeBuySlug()) {
			console.warn(
				'[lemonsqueezy] Variant env is a checkout /buy/ slug, not the numeric API variant id. Static checkout will not redirect back to Krona. Set the numeric id from Product → variant → Copy ID.',
			);
		}
		return buildCheckoutUrl({ ...options, appOrigin });
	}

	const storeId = requireLemonSqueezyStoreId();

	const { data, error } = await createCheckout(storeId, variantId, {
		checkoutData: {
			email: options.email ?? undefined,
			custom: { user_id: options.userId },
		},
		productOptions: {
			redirectUrl,
			receiptButtonText: 'Continue to Krona',
			receiptLinkUrl: redirectUrl,
		},
	});

	const apiUrl = data?.data?.attributes?.url;
	if (!error && apiUrl) {
		return apiUrl;
	}

	const detail =
		error && typeof error === 'object' && 'cause' in error
			? String((error as { cause?: unknown }).cause)
			: error?.message;
	if (options.requireApi) {
		throw new Error(detail ?? error?.message ?? 'createCheckout failed');
	}
	console.warn(
		'[lemonsqueezy] createCheckout failed, using static checkout URL:',
		detail ?? error?.message,
		`(store=${storeId}, variant=${variantId}, interval=${interval})`,
	);
	return buildCheckoutUrl({ ...options, appOrigin });
}
