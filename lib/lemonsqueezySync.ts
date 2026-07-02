import { listSubscriptions } from '@lemonsqueezy/lemonsqueezy.js';
import {
	getLemonSqueezyStoreId,
	isLemonSqueezyApiConfigured,
} from '@/lib/lemonsqueezyConfig';
import { ensureLemonSqueezySdk } from '@/lib/lemonsqueezyServer';
import { mapLemonSubscriptionStatus } from '@/lib/subscription';
import { createAdminClient } from '@/utils/supabase/admin';

const ACCESSIBLE_LEMON_STATUSES = new Set([
	'on_trial',
	'active',
	'paused',
	'past_due',
	'cancelled',
]);

type LemonSubscriptionResource = {
	id: string;
	attributes?: {
		status?: string;
		trial_ends_at?: string | null;
		renews_at?: string | null;
		ends_at?: string | null;
		customer_id?: number | string;
		variant_id?: number | string;
		created_at?: string;
		card_brand?: string | null;
		card_last_four?: string | null;
		urls?: {
			customer_portal?: string;
			update_payment_method?: string;
		};
	};
};

export type LemonSubscriptionDetails = {
	status: ReturnType<typeof mapLemonSubscriptionStatus>;
	trialEndsAt: string | null;
	currentPeriodEnd: string | null;
	endsAt: string | null;
	lemonSubscriptionId: string;
	lemonCustomerId: string | null;
	variantId: string | null;
	portalUrl: string | null;
	updatePaymentUrl: string | null;
	cardBrand: string | null;
	cardLastFour: string | null;
};

async function listAccessibleSubscriptions(email: string) {
	if (!isLemonSqueezyApiConfigured()) {
		console.warn(
			'[lemonsqueezy sync] LEMONSQUEEZY_API_KEY or LEMONSQUEEZY_STORE_ID is not set',
		);
		return null;
	}
	if (!ensureLemonSqueezySdk()) {
		return null;
	}

	const storeId = getLemonSqueezyStoreId();
	if (!storeId || !email.trim()) return null;

	const { data, error } = await listSubscriptions({
		filter: { storeId, userEmail: email.trim() },
	});

	if (error) {
		console.error('[lemonsqueezy sync] listSubscriptions failed:', error.message);
		return null;
	}
	if (!data?.data?.length) return null;

	const candidates = (data.data as LemonSubscriptionResource[]).filter((sub) =>
		ACCESSIBLE_LEMON_STATUSES.has(sub.attributes?.status ?? ''),
	);

	if (!candidates.length) return null;

	// After resubscribe, customers may have an old cancelled sub plus a new active/trial one.
	const activeLike = candidates.filter(
		(sub) => sub.attributes?.status !== 'cancelled',
	);
	const pool = activeLike.length > 0 ? activeLike : candidates;

	pool.sort((a, b) => {
		const byStatus =
			subscriptionPriority(a.attributes?.status) -
			subscriptionPriority(b.attributes?.status);
		if (byStatus !== 0) return byStatus;
		const aCreated = a.attributes?.created_at ?? '';
		const bCreated = b.attributes?.created_at ?? '';
		return bCreated.localeCompare(aCreated);
	});

	return pool[0];
}

function detailsFromLemonSubscription(
	sub: LemonSubscriptionResource,
): LemonSubscriptionDetails | null {
	const attrs = sub.attributes;
	if (!attrs?.status) return null;

	const status = mapLemonSubscriptionStatus(attrs.status);
	const trialEnds = attrs.trial_ends_at ?? null;
	const renewsAt = attrs.renews_at ?? null;
	const endsAt = attrs.ends_at ?? null;

	return {
		status,
		trialEndsAt: trialEnds,
		currentPeriodEnd:
			status === 'trialing' ? trialEnds ?? renewsAt : renewsAt ?? trialEnds,
		endsAt,
		lemonSubscriptionId: sub.id,
		lemonCustomerId:
			attrs.customer_id != null ? String(attrs.customer_id) : null,
		variantId: attrs.variant_id != null ? String(attrs.variant_id) : null,
		portalUrl: attrs.urls?.customer_portal ?? null,
		updatePaymentUrl: attrs.urls?.update_payment_method ?? null,
		cardBrand: attrs.card_brand ?? null,
		cardLastFour: attrs.card_last_four ?? null,
	};
}

/** Live subscription details from Lemon Squeezy (portal + payment method). */
export async function fetchLemonSubscriptionDetails(
	email: string,
): Promise<LemonSubscriptionDetails | null> {
	const sub = await listAccessibleSubscriptions(email);
	if (!sub) return null;
	return detailsFromLemonSubscription(sub);
}

function subscriptionPriority(status: string | undefined): number {
	switch (status) {
		case 'on_trial':
			return 0;
		case 'active':
			return 1;
		case 'paused':
		case 'past_due':
			return 2;
		case 'cancelled':
			return 3;
		default:
			return 9;
	}
}

function rowFromLemonSubscription(sub: LemonSubscriptionResource) {
	const details = detailsFromLemonSubscription(sub);
	if (!details) return null;

	return {
		status: details.status,
		trial_ends_at: details.trialEndsAt,
		current_period_end: details.currentPeriodEnd,
		ends_at: details.endsAt,
		lemon_subscription_id: details.lemonSubscriptionId,
		lemon_customer_id: details.lemonCustomerId,
		lemon_order_id: null,
		variant_id: details.variantId,
		portal_url: details.portalUrl ?? details.updatePaymentUrl,
	};
}

/**
 * Pull the customer's subscription from Lemon Squeezy and upsert `user_subscriptions`.
 * Used after checkout when the webhook is delayed or missed.
 */
export async function syncSubscriptionFromLemonSqueezy(
	userId: string,
	email: string,
): Promise<boolean> {
	const sub = await listAccessibleSubscriptions(email);
	if (!sub) return false;

	const row = rowFromLemonSubscription(sub);
	if (!row) return false;

	const admin = createAdminClient();
	const { error: upsertError } = await admin.from('user_subscriptions').upsert(
		{
			user_id: userId,
			...row,
			updated_at: new Date().toISOString(),
		},
		{ onConflict: 'user_id' },
	);

	if (upsertError) {
		console.error('[lemonsqueezy sync] upsert failed:', upsertError.message);
		return false;
	}

	return true;
}
