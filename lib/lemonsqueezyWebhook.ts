import type { SubscriptionStatus } from '@/lib/subscription';
import { mapLemonSubscriptionStatus } from '@/lib/subscription';

type LemonWebhookPayload = {
	meta?: {
		event_name?: string;
		custom_data?: Record<string, string | number | boolean>;
	};
	data?: {
		id?: string;
		type?: string;
		attributes?: {
			status?: string;
			user_email?: string;
			user_name?: string;
			customer_id?: number | string;
			order_id?: number | string;
			subscription_id?: number | string;
			variant_id?: number | string;
			trial_ends_at?: string | null;
			renews_at?: string | null;
			ends_at?: string | null;
			billing_reason?: string;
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
	const custom = payload.meta?.custom_data;
	if (!custom) return null;

	const raw = custom.user_id ?? custom.userId;
	if (raw == null) return null;
	const id = String(raw).trim();
	return id.length > 0 ? id : null;
}

/** Customer email from subscription (or related) webhook payload attributes. */
export function parseCustomerEmailFromWebhook(
	payload: LemonWebhookPayload,
): string | null {
	const email = payload.data?.attributes?.user_email?.trim();
	return email && email.length > 0 ? email : null;
}

function subscriptionRowFromAttributes(
	attrs: NonNullable<LemonWebhookPayload['data']>['attributes'],
	options: {
		subscriptionId: string | null;
		defaultStatus?: SubscriptionStatus;
	},
) {
	const lemonStatus = attrs?.status;
	const status = lemonStatus
		? mapLemonSubscriptionStatus(lemonStatus)
		: (options.defaultStatus ?? null);
	if (!status) return null;

	const trialEnds = attrs?.trial_ends_at ?? null;
	const renewsAt = attrs?.renews_at ?? null;
	const endsAt = attrs?.ends_at ?? null;

	return {
		status,
		trial_ends_at: trialEnds,
		current_period_end:
			status === 'trialing' ? trialEnds ?? renewsAt : renewsAt ?? trialEnds,
		ends_at: endsAt,
		lemon_subscription_id: options.subscriptionId,
		lemon_customer_id:
			attrs?.customer_id != null ? String(attrs.customer_id) : null,
		lemon_order_id: attrs?.order_id != null ? String(attrs.order_id) : null,
		variant_id: attrs?.variant_id != null ? String(attrs.variant_id) : null,
		portal_url:
			attrs?.urls?.customer_portal ??
			attrs?.urls?.update_payment_method ??
			null,
	};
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
	const data = payload.data;
	const attrs = data?.attributes;
	if (!attrs) return null;

	const dataType = data?.type ?? '';

	if (dataType === 'subscription-invoices') {
		const subscriptionId =
			attrs.subscription_id != null ? String(attrs.subscription_id) : null;
		// Invoice status `paid` must never map through the subscription default
		// branch as inactive — payment success means the sub stays/becomes active.
		const invoiceStatus = attrs.status?.trim().toLowerCase();
		const statusFromInvoice =
			!invoiceStatus || invoiceStatus === 'paid'
				? ('active' as const)
				: mapLemonSubscriptionStatus(invoiceStatus);
		return {
			status: statusFromInvoice,
			trial_ends_at: attrs.trial_ends_at ?? null,
			current_period_end:
				attrs.renews_at ?? attrs.trial_ends_at ?? null,
			ends_at: attrs.ends_at ?? null,
			lemon_subscription_id: subscriptionId,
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

	if (!attrs.status) return null;

	return subscriptionRowFromAttributes(attrs, {
		subscriptionId: data?.id ? String(data.id) : null,
	});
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
