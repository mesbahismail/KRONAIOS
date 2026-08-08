import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { PurchaseEventDraft } from '@/lib/purchaseTrackingParse';

export type PurchaseEventInput = PurchaseEventDraft & {
	userId: string;
};

export type PurchaseEventRow = {
	id: string;
	lemon_order_id: string;
	value: number;
	currency: string;
	item_id: string;
	item_name: string;
	variant_id: string | null;
};

export {
	lemonCentsToMajor,
	parsePurchaseFromLemonWebhook,
	resolvePlanFromVariantId,
} from '@/lib/purchaseTrackingParse';

/** Table from migration 20260808140000 — cast until types_db is regenerated. */
function purchaseTable(admin: SupabaseClient) {
	return admin.from('purchase_events' as never);
}

export async function upsertPurchaseEvent(
	admin: SupabaseClient,
	input: PurchaseEventInput,
): Promise<{ ok: true; created: boolean } | { ok: false; error: string }> {
	const { error, data } = await purchaseTable(admin)
		.upsert(
			{
				user_id: input.userId,
				lemon_order_id: input.lemonOrderId,
				value: input.value,
				currency: input.currency.toUpperCase(),
				item_id: input.itemId,
				item_name: input.itemName,
				variant_id: input.variantId ?? null,
				source_event: input.sourceEvent ?? null,
			},
			{ onConflict: 'lemon_order_id', ignoreDuplicates: true },
		)
		.select('id')
		.maybeSingle();

	if (error) {
		if (error.code === '23505') return { ok: true, created: false };
		return { ok: false, error: error.message };
	}

	return { ok: true, created: Boolean((data as { id?: string } | null)?.id) };
}

export async function listUntrackedPurchaseEvents(
	admin: SupabaseClient,
	userId: string,
): Promise<PurchaseEventRow[]> {
	const { data, error } = await purchaseTable(admin)
		.select('id, lemon_order_id, value, currency, item_id, item_name, variant_id')
		.eq('user_id', userId)
		.is('client_tracked_at', null)
		.order('created_at', { ascending: true });

	if (error) {
		console.error('[purchase_events] list failed:', error.message);
		return [];
	}

	const rows = (data as PurchaseEventRow[] | null) ?? [];
	return rows.map((row) => ({
		id: row.id,
		lemon_order_id: row.lemon_order_id,
		value: Number(row.value),
		currency: row.currency,
		item_id: row.item_id,
		item_name: row.item_name,
		variant_id: row.variant_id,
	}));
}

export async function markPurchaseEventsClientTracked(
	admin: SupabaseClient,
	userId: string,
	lemonOrderIds: string[],
): Promise<void> {
	const ids = lemonOrderIds.map((id) => id.trim()).filter(Boolean);
	if (ids.length === 0) return;

	const { error } = await purchaseTable(admin)
		.update({ client_tracked_at: new Date().toISOString() })
		.eq('user_id', userId)
		.in('lemon_order_id', ids)
		.is('client_tracked_at', null);

	if (error) {
		console.error('[purchase_events] mark tracked failed:', error.message);
	}
}
