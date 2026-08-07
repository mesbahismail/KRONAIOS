import { NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { createSubscriptionCheckoutUrl } from '@/lib/lemonsqueezyCheckout';
import { DEFAULT_BILLING_INTERVAL } from '@/lib/billingPlans';
import {
	fetchLemonSubscriptionDetails,
	syncSubscriptionFromLemonSqueezy,
} from '@/lib/lemonsqueezySync';
import {
	getAccessBlockReason,
	type SubscriptionStatus,
	type UserSubscriptionRow,
} from '@/lib/subscription';
import {
	formatPaymentMethodLabel,
	resolveBillingDate,
	subscriptionStatusLabel,
} from '@/lib/subscriptionDisplay';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

const SUBSCRIPTION_COLUMNS =
	'status,trial_ends_at,current_period_end,ends_at,lemon_subscription_id,portal_url,variant_id,updated_at' as const;

export async function GET() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	const isAdmin = userIsAdmin({ email: access.email, role: access.role });

	if (isAdmin) {
		return NextResponse.json({
			isAdmin: true,
			hasAccess: true,
			planName: 'Krona (Admin)',
			status: 'active' as SubscriptionStatus,
			statusLabel: 'Admin access',
			nextPaymentLabel: 'Next payment',
			nextPaymentDate: null,
			nextPaymentDateFormatted: '—',
			paymentMethod: 'Not billed',
			portalUrl: null,
			updatePaymentUrl: null,
			checkoutUrl: null,
		});
	}

	let { data: subscription } = await supabase
		.from('user_subscriptions')
		.select(SUBSCRIPTION_COLUMNS)
		.eq('user_id', user.id)
		.maybeSingle();

	const needsSyncFromLemon =
		Boolean(user.email) &&
		(!subscription ||
			!subscription.lemon_subscription_id ||
			!subscription.portal_url ||
			subscription.status === 'inactive' ||
			subscription.status === 'cancelled' ||
			subscription.status === 'expired' ||
			subscription.status === 'past_due' ||
			!userHasAppAccess(access));

	if (needsSyncFromLemon) {
		try {
			await syncSubscriptionFromLemonSqueezy(user.id, user.email!);
		} catch (err) {
			console.error('[subscription/details] sync failed:', err);
		}
		const refreshed = await supabase
			.from('user_subscriptions')
			.select(SUBSCRIPTION_COLUMNS)
			.eq('user_id', user.id)
			.maybeSingle();
		subscription = refreshed.data;
	}

	let lemonDetails = null;
	if (user.email) {
		try {
			lemonDetails = await fetchLemonSubscriptionDetails(user.email);
		} catch (err) {
			console.error('[subscription/details] lemon fetch failed:', err);
		}
	}

	const sub = subscription as UserSubscriptionRow | null;
	let status = (sub?.status ?? 'inactive') as SubscriptionStatus;
	let trialEndsAt = sub?.trial_ends_at ?? null;
	let currentPeriodEnd = sub?.current_period_end ?? null;
	let endsAt = sub?.ends_at ?? null;

	// If Lemon Squeezy already shows a newer active subscription, prefer it for display.
	if (
		lemonDetails &&
		['trialing', 'active', 'paused', 'past_due'].includes(lemonDetails.status) &&
		['cancelled', 'inactive', 'expired'].includes(status)
	) {
		status = lemonDetails.status;
		trialEndsAt = lemonDetails.trialEndsAt;
		currentPeriodEnd = lemonDetails.currentPeriodEnd;
		endsAt = lemonDetails.endsAt;
	}

	const billing = resolveBillingDate({
		status,
		trial_ends_at: trialEndsAt,
		current_period_end: currentPeriodEnd,
		ends_at: endsAt,
	});

	const portalUrl =
		lemonDetails?.portalUrl ?? sub?.portal_url ?? null;
	const updatePaymentUrl =
		lemonDetails?.updatePaymentUrl ??
		(lemonDetails?.portalUrl ? null : sub?.portal_url) ??
		null;

	const checkoutUrl = await createSubscriptionCheckoutUrl({
		userId: user.id,
		email: user.email,
		interval: DEFAULT_BILLING_INTERVAL,
	});

	const blockReason = getAccessBlockReason({
		status,
		trial_ends_at: trialEndsAt,
		current_period_end: currentPeriodEnd,
		ends_at: endsAt,
	});

	const refreshedAccess = await fetchUserAccessContextForUser(supabase, user);

	return NextResponse.json({
		isAdmin: false,
		hasAccess: userHasAppAccess(refreshedAccess),
		blockReason: blockReason === 'none' ? null : blockReason,
		planName: 'Krona',
		status,
		statusLabel: subscriptionStatusLabel(status),
		nextPaymentLabel: billing.label,
		nextPaymentDate: billing.date,
		nextPaymentDateFormatted: billing.date
			? new Date(billing.date).toLocaleDateString(undefined, {
					year: 'numeric',
					month: 'short',
					day: 'numeric',
				})
			: '—',
		trialEndsAt,
		paymentMethod: formatPaymentMethodLabel({
			cardBrand: lemonDetails?.cardBrand,
			cardLastFour: lemonDetails?.cardLastFour,
		}),
		portalUrl,
		updatePaymentUrl,
		lemonSubscriptionId: sub?.lemon_subscription_id ?? lemonDetails?.lemonSubscriptionId ?? null,
		checkoutUrl: status === 'inactive' || status === 'expired' ? checkoutUrl : null,
	});
}
