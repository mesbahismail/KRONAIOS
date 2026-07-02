import { createCheckout } from '@lemonsqueezy/lemonsqueezy.js';
import {
	getAppOrigin,
	getLemonSqueezyApiVariantId,
	isLemonSqueezyApiConfigured,
	lemonSqueezyVariantIdLooksLikeBuySlug,
} from '@/lib/lemonsqueezyConfig';
import { ensureLemonSqueezySdk, requireLemonSqueezyStoreId } from '@/lib/lemonsqueezyServer';
import { buildCheckoutUrl, getPostCheckoutRedirectUrl } from '@/lib/subscription';

export async function createSubscriptionCheckoutUrl(options: {
	userId: string;
	email?: string | null;
	/** When true, never fall back to static share links (required for redirect_url). */
	requireApi?: boolean;
}): Promise<string> {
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

	const variantId = getLemonSqueezyApiVariantId();
	if (!variantId) {
		if (options.requireApi) {
			throw new Error('LEMONSQUEEZY_VARIANT_ID must be the numeric API variant id');
		}
		if (lemonSqueezyVariantIdLooksLikeBuySlug()) {
			console.warn(
				'[lemonsqueezy] LEMONSQUEEZY_VARIANT_ID is a checkout /buy/ slug, not the numeric API variant id. Static checkout will not redirect back to Krona. Set LEMONSQUEEZY_VARIANT_ID to the number from Product → variant → Copy ID.',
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
		`(store=${storeId}, variant=${variantId})`,
	);
	return buildCheckoutUrl({ ...options, appOrigin });
}
