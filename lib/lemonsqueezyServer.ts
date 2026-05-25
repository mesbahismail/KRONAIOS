import { lemonSqueezySetup } from '@lemonsqueezy/lemonsqueezy.js';
import {
	getLemonSqueezyApiKey,
	getLemonSqueezyStoreId,
	isLemonSqueezyApiConfigured,
} from '@/lib/lemonsqueezyConfig';

let sdkReady = false;

/** Initialize the Lemon Squeezy SDK (server-only). No-op if API key or store ID is missing. */
export function ensureLemonSqueezySdk(): boolean {
	if (sdkReady) return true;
	if (!isLemonSqueezyApiConfigured()) return false;

	const apiKey = getLemonSqueezyApiKey();
	if (!apiKey) return false;

	lemonSqueezySetup({ apiKey });
	sdkReady = true;
	return true;
}

export function requireLemonSqueezyStoreId(): string {
	const storeId = getLemonSqueezyStoreId();
	if (!storeId) {
		throw new Error(
			'LEMONSQUEEZY_STORE_ID is not set (use numeric id e.g. 381977 or your store dashboard URL).',
		);
	}
	return storeId;
}
