import { NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { createSubscriptionCheckoutUrl } from '@/lib/lemonsqueezyCheckout';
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

	if (
		user.email &&
		(subscription?.status === 'inactive' ||
			!subscription?.lemon_subscription_id ||
			!subscription?.portal_url)
	) {
		try {
			await syncSubscriptionFromLemonSqueezy(user.id, user.email);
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
	const status = (sub?.status ?? 'inactive') as SubscriptionStatus;
	const billing = resolveBillingDate({
		status,
		trial_ends_at: sub?.trial_ends_at,
		current_period_end: sub?.current_period_end,
		ends_at: sub?.ends_at,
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
	});

	const blockReason = getAccessBlockReason({
		status,
		trial_ends_at: sub?.trial_ends_at ?? null,
		current_period_end: sub?.current_period_end ?? null,
		ends_at: sub?.ends_at ?? null,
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
		trialEndsAt: sub?.trial_ends_at ?? null,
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
