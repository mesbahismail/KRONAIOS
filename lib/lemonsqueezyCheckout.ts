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
}): Promise<string> {
	const appOrigin = getAppOrigin();
	const redirectUrl = getPostCheckoutRedirectUrl(appOrigin);

	if (!isLemonSqueezyApiConfigured() || !ensureLemonSqueezySdk()) {
		return buildCheckoutUrl({ ...options, appOrigin });
	}

	const variantId = getLemonSqueezyApiVariantId();
	if (!variantId) {
		if (lemonSqueezyVariantIdLooksLikeBuySlug()) {
			console.warn(
				'[lemonsqueezy] LEMONSQUEEZY_VARIANT_ID is a checkout /buy/ slug, not the numeric API variant id. Using static checkout URL. Set LEMONSQUEEZY_VARIANT_ID to the number from Product → variant → Copy ID.',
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
	console.warn(
		'[lemonsqueezy] createCheckout failed, using static checkout URL:',
		detail ?? error?.message,
		`(store=${storeId}, variant=${variantId})`,
	);
	return buildCheckoutUrl({ ...options, appOrigin });
}
