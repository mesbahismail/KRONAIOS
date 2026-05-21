import type { SubscriptionStatus } from '@/lib/subscription';
import { mapLemonSubscriptionStatus } from '@/lib/subscription';

type LemonWebhookPayload = {
	meta?: {
		event_name?: string;
		custom_data?: Record<string, string | number | boolean>;
	};
	data?: {
		id?: string;
		attributes?: {
			status?: string;
			customer_id?: number | string;
			order_id?: number | string;
			variant_id?: number | string;
			trial_ends_at?: string | null;
			renews_at?: string | null;
			ends_at?: string | null;
			urls?: {
				customer_portal?: string;
				update_payment_method?: string;
			};
		};
	};
};

export function parseUserIdFromWebhook(
	payload: LemonWebhookPayload,
): string | null {
	const raw = payload.meta?.custom_data?.user_id;
	if (raw == null) return null;
	const id = String(raw).trim();
	return id.length > 0 ? id : null;
}

export function subscriptionRowFromWebhook(payload: LemonWebhookPayload): {
	status: SubscriptionStatus;
	trial_ends_at: string | null;
	current_period_end: string | null;
	ends_at: string | null;
	lemon_subscription_id: string | null;
	lemon_customer_id: string | null;
	lemon_order_id: string | null;
	variant_id: string | null;
	portal_url: string | null;
} | null {
	const attrs = payload.data?.attributes;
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
		lemon_subscription_id: payload.data?.id ? String(payload.data.id) : null,
		lemon_customer_id:
			attrs.customer_id != null ? String(attrs.customer_id) : null,
		lemon_order_id: attrs.order_id != null ? String(attrs.order_id) : null,
		variant_id: attrs.variant_id != null ? String(attrs.variant_id) : null,
		portal_url:
			attrs.urls?.customer_portal ??
			attrs.urls?.update_payment_method ??
			null,
	};
}

export const LEMON_SUBSCRIPTION_EVENTS = new Set([
	'subscription_created',
	'subscription_updated',
	'subscription_cancelled',
	'subscription_resumed',
	'subscription_expired',
	'subscription_paused',
	'subscription_unpaused',
	'subscription_payment_success',
	'subscription_payment_failed',
]);
