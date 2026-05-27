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
		urls?: {
			customer_portal?: string;
			update_payment_method?: string;
		};
	};
};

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
	const attrs = sub.attributes;
	if (!attrs?.status) return null;

	const status = mapLemonSubscriptionStatus(attrs.status);
	const trialEnds = attrs.trial_ends_at ?? null;
	const renewsAt = attrs.renews_at ?? null;
	const endsAt = attrs.ends_at ?? null;

	return {
		status,
		trial_ends_at: trialEnds,
		current_period_end:
			status === 'trialing' ? trialEnds ?? renewsAt : renewsAt ?? trialEnds,
		ends_at: endsAt,
		lemon_subscription_id: sub.id,
		lemon_customer_id:
			attrs.customer_id != null ? String(attrs.customer_id) : null,
		lemon_order_id: null,
		variant_id: attrs.variant_id != null ? String(attrs.variant_id) : null,
		portal_url:
			attrs.urls?.customer_portal ??
			attrs.urls?.update_payment_method ??
			null,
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
	if (!isLemonSqueezyApiConfigured() || !ensureLemonSqueezySdk()) {
		return false;
	}

	const storeId = getLemonSqueezyStoreId();
	if (!storeId || !email.trim()) return false;

	const { data, error } = await listSubscriptions({
		filter: { storeId, userEmail: email.trim() },
	});

	if (error || !data?.data?.length) {
		return false;
	}

	const candidates = (data.data as LemonSubscriptionResource[]).filter((sub) =>
		ACCESSIBLE_LEMON_STATUSES.has(sub.attributes?.status ?? ''),
	);

	if (!candidates.length) return false;

	candidates.sort((a, b) => {
		const byStatus =
			subscriptionPriority(a.attributes?.status) -
			subscriptionPriority(b.attributes?.status);
		if (byStatus !== 0) return byStatus;
		const aCreated = a.attributes?.created_at ?? '';
		const bCreated = b.attributes?.created_at ?? '';
		return bCreated.localeCompare(aCreated);
	});

	const row = rowFromLemonSubscription(candidates[0]);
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
