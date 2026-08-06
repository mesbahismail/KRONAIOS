import 'server-only';

import { createAdminClient } from '@/utils/supabase/admin';
import { getResendClient } from '@/lib/email/client';
import {
	SEQUENCE_DEFINITIONS,
	delayMsForStep,
	getAutomationId,
	getFreeToProEnrollAfterDays,
	getMarketingSuppressionHours,
	isEmailTestMode,
	RESEND_LIFECYCLE_EVENTS,
	shouldRunLocalSequenceRunner,
} from '@/lib/email/config';
import {
	getUserFirstName,
	recentlyReceivedMarketing,
	userHasFocusSession,
	userHasProject,
	userIsPro,
} from '@/lib/email/behavior';
import {
	canSendMarketing,
	ensureEmailPreferences,
	getEmailPreferences,
} from '@/lib/email/preferences';
import { recordEmailEvent, sendTransactionalEmail } from '@/lib/email/send';
import { renderEmailTemplate } from '@/lib/email/templates';
import type { EmailSequenceKey } from '@/lib/email/types';

type EnrollmentRow = {
	id: string;
	user_id: string;
	sequence_key: EmailSequenceKey;
	status: string;
	enrolled_at: string;
	completed_at: string | null;
	cancelled_at: string | null;
	external_automation_id: string | null;
	metadata: Record<string, unknown> | null;
};

async function resolveUserEmail(userId: string): Promise<string | null> {
	const admin = createAdminClient();
	const { data, error } = await admin.auth.admin.getUserById(userId);
	if (error) {
		console.warn('[email.sequences] getUserById failed:', error.message);
		return null;
	}
	return data.user?.email?.trim() || null;
}

async function fireResendLifecycleEvent(input: {
	event: string;
	email: string;
	payload?: Record<string, unknown>;
}): Promise<{ ok: true; id?: string } | { ok: false; error: string }> {
	const resend = getResendClient();
	if (!resend) {
		return { ok: false, error: 'Resend not configured' };
	}
	try {
		const { data, error } = await resend.events.send({
			event: input.event,
			email: input.email,
			payload: input.payload,
		});
		if (error) {
			return { ok: false, error: error.message };
		}
		return { ok: true, id: (data as { id?: string } | null)?.id };
	} catch (err) {
		return {
			ok: false,
			error: err instanceof Error ? err.message : 'events.send failed',
		};
	}
}

function buildStepSchedule(sequenceKey: EmailSequenceKey): Array<{
	emailKey: string;
	dueAt: string;
	sentAt: string | null;
	skipped: boolean;
}> {
	const def = SEQUENCE_DEFINITIONS[sequenceKey];
	const now = Date.now();
	return def.steps.map((step) => ({
		emailKey: step.emailKey,
		dueAt: new Date(now + delayMsForStep(step.delayDays)).toISOString(),
		sentAt: null,
		skipped: false,
	}));
}

async function insertEnrollment(input: {
	userId: string;
	sequenceKey: EmailSequenceKey;
	metadata?: Record<string, unknown>;
}): Promise<
	| { ok: true; enrollment: EnrollmentRow; created: boolean }
	| { ok: false; error: string }
> {
	const admin = createAdminClient();
	const schedule = buildStepSchedule(input.sequenceKey);
	const automationId = getAutomationId(input.sequenceKey);

	const { data, error } = await admin
		.from('email_sequence_enrollments')
		.insert({
			user_id: input.userId,
			sequence_key: input.sequenceKey,
			status: 'active',
			external_automation_id: automationId,
			metadata: {
				driver: shouldRunLocalSequenceRunner() ? 'local' : 'resend_automation',
				test_mode: isEmailTestMode(),
				steps: schedule,
				...(input.metadata ?? {}),
			},
		})
		.select('*')
		.single();

	if (error) {
		if (error.code === '23505') {
			const { data: existing } = await admin
				.from('email_sequence_enrollments')
				.select('*')
				.eq('user_id', input.userId)
				.eq('sequence_key', input.sequenceKey)
				.maybeSingle();
			if (existing) {
				return {
					ok: true,
					enrollment: existing as EnrollmentRow,
					created: false,
				};
			}
		}
		return { ok: false, error: error.message };
	}

	return { ok: true, enrollment: data as EnrollmentRow, created: true };
}

export async function cancelSequenceEnrollment(
	userId: string,
	sequenceKey: EmailSequenceKey,
	reason: string,
): Promise<void> {
	const admin = createAdminClient();
	const now = new Date().toISOString();
	const { data: existing } = await admin
		.from('email_sequence_enrollments')
		.select('id, metadata')
		.eq('user_id', userId)
		.eq('sequence_key', sequenceKey)
		.eq('status', 'active')
		.maybeSingle();

	if (!existing?.id) return;

	const { data } = await admin
		.from('email_sequence_enrollments')
		.update({
			status: 'cancelled',
			cancelled_at: now,
			metadata: {
				...((existing.metadata as Record<string, unknown> | null) ?? {}),
				cancel_reason: reason,
			},
		})
		.eq('id', existing.id)
		.select('id')
		.maybeSingle();

	if (data?.id) {
		await recordEmailEvent({
			userId,
			sequenceKey,
			eventType: 'cancelled',
			metadata: { reason },
		});
	}

	const email = await resolveUserEmail(userId);
	if (email) {
		await fireResendLifecycleEvent({
			event: RESEND_LIFECYCLE_EVENTS.sequenceCancel,
			email,
			payload: { sequence_key: sequenceKey, reason, user_id: userId },
		});
	}
}

export async function cancelFreeMarketingSequences(
	userId: string,
	reason: string,
): Promise<void> {
	await cancelSequenceEnrollment(userId, 'new_user_onboarding', reason);
	await cancelSequenceEnrollment(userId, 'free_to_pro', reason);
}

export async function enrollInNewUserOnboarding(
	userId: string,
	options?: { welcomeAlreadySent?: boolean },
): Promise<{
	ok: boolean;
	created?: boolean;
	error?: string;
}> {
	await ensureEmailPreferences(userId);
	const prefs = await getEmailPreferences(userId);
	if (!canSendMarketing(prefs, 'onboarding')) {
		return { ok: true, created: false, error: 'onboarding_disabled' };
	}
	if (await userIsPro(userId)) {
		return { ok: true, created: false, error: 'already_pro' };
	}

	const email = await resolveUserEmail(userId);
	if (!email) return { ok: false, error: 'missing_email' };

	const welcomeAlreadySent = Boolean(options?.welcomeAlreadySent);
	const inserted = await insertEnrollment({
		userId,
		sequenceKey: 'new_user_onboarding',
		metadata: welcomeAlreadySent
			? {
					welcome_sent_directly: true,
					steps: buildStepSchedule('new_user_onboarding').map((step) =>
						step.emailKey === 'onboarding.welcome'
							? { ...step, sentAt: new Date().toISOString() }
							: step,
					),
				}
			: undefined,
	});
	if (!inserted.ok) return { ok: false, error: inserted.error };
	if (!inserted.created) return { ok: true, created: false };

	await recordEmailEvent({
		userId,
		sequenceKey: 'new_user_onboarding',
		emailKey: 'onboarding.welcome',
		eventType: 'enrolled',
	});

	const eventResult = await fireResendLifecycleEvent({
		event: RESEND_LIFECYCLE_EVENTS.userConfirmed,
		email,
		payload: {
			user_id: userId,
			sequence_key: 'new_user_onboarding',
			test_mode: isEmailTestMode(),
			first_name: await getUserFirstName(userId),
		},
	});

	if (!eventResult.ok) {
		console.warn(
			'[email.sequences] Resend event krona.user.confirmed failed:',
			eventResult.error,
		);
	}

	// Day-0 welcome is sent transactionally in notifyUserConfirmed; only run
	// remaining local steps when the runner is enabled.
	if (shouldRunLocalSequenceRunner() && !welcomeAlreadySent) {
		await processDueSequenceSteps({ userId, sequenceKey: 'new_user_onboarding' });
	}

	return { ok: true, created: true };
}

export async function enrollInFreeToProSequence(userId: string): Promise<{
	ok: boolean;
	created?: boolean;
	error?: string;
}> {
	await ensureEmailPreferences(userId);
	const prefs = await getEmailPreferences(userId);
	if (!canSendMarketing(prefs, 'pro_offers')) {
		return { ok: true, created: false, error: 'pro_offers_disabled' };
	}
	if (await userIsPro(userId)) {
		return { ok: true, created: false, error: 'already_pro' };
	}
	if (await recentlyReceivedMarketing(userId, getMarketingSuppressionHours())) {
		return { ok: true, created: false, error: 'marketing_suppressed' };
	}

	const email = await resolveUserEmail(userId);
	if (!email) return { ok: false, error: 'missing_email' };

	const inserted = await insertEnrollment({
		userId,
		sequenceKey: 'free_to_pro',
	});
	if (!inserted.ok) return { ok: false, error: inserted.error };
	if (!inserted.created) return { ok: true, created: false };

	await recordEmailEvent({
		userId,
		sequenceKey: 'free_to_pro',
		eventType: 'enrolled',
	});

	const eventResult = await fireResendLifecycleEvent({
		event: RESEND_LIFECYCLE_EVENTS.stillFree,
		email,
		payload: {
			user_id: userId,
			sequence_key: 'free_to_pro',
			test_mode: isEmailTestMode(),
			first_name: await getUserFirstName(userId),
		},
	});
	if (!eventResult.ok) {
		console.warn(
			'[email.sequences] Resend event krona.user.still_free failed:',
			eventResult.error,
		);
	}

	if (shouldRunLocalSequenceRunner()) {
		await processDueSequenceSteps({ userId, sequenceKey: 'free_to_pro' });
	}

	return { ok: true, created: true };
}

export async function enrollInProOnboarding(userId: string): Promise<{
	ok: boolean;
	created?: boolean;
	error?: string;
}> {
	if (!(await userIsPro(userId))) {
		return { ok: false, error: 'not_pro' };
	}

	await cancelFreeMarketingSequences(userId, 'upgraded_to_pro');
	await ensureEmailPreferences(userId);

	const email = await resolveUserEmail(userId);
	if (!email) return { ok: false, error: 'missing_email' };

	const inserted = await insertEnrollment({
		userId,
		sequenceKey: 'pro_onboarding',
	});
	if (!inserted.ok) return { ok: false, error: inserted.error };
	if (!inserted.created) return { ok: true, created: false };

	await recordEmailEvent({
		userId,
		sequenceKey: 'pro_onboarding',
		eventType: 'enrolled',
	});

	await fireResendLifecycleEvent({
		event: RESEND_LIFECYCLE_EVENTS.becamePro,
		email,
		payload: { user_id: userId },
	});

	const eventResult = await fireResendLifecycleEvent({
		event: RESEND_LIFECYCLE_EVENTS.upgradedToPro,
		email,
		payload: {
			user_id: userId,
			sequence_key: 'pro_onboarding',
			test_mode: isEmailTestMode(),
			first_name: await getUserFirstName(userId),
		},
	});
	if (!eventResult.ok) {
		console.warn(
			'[email.sequences] Resend event krona.user.upgraded_to_pro failed:',
			eventResult.error,
		);
	}

	if (shouldRunLocalSequenceRunner()) {
		await processDueSequenceSteps({ userId, sequenceKey: 'pro_onboarding' });
	}

	return { ok: true, created: true };
}

export async function resetSequenceEnrollment(
	userId: string,
	sequenceKey: EmailSequenceKey,
): Promise<{ ok: boolean; error?: string }> {
	if (!isEmailTestMode()) {
		return { ok: false, error: 'reset_only_in_test_mode' };
	}
	const admin = createAdminClient();
	await admin
		.from('email_sequence_enrollments')
		.delete()
		.eq('user_id', userId)
		.eq('sequence_key', sequenceKey);
	return { ok: true };
}

type StepMeta = {
	emailKey: string;
	dueAt: string;
	sentAt: string | null;
	skipped?: boolean;
};

async function shouldSkipStep(
	userId: string,
	sequenceKey: EmailSequenceKey,
	emailKey: string,
): Promise<{ skip: boolean; reason?: string }> {
	if (await userIsPro(userId)) {
		if (sequenceKey === 'new_user_onboarding' || sequenceKey === 'free_to_pro') {
			return { skip: true, reason: 'is_pro' };
		}
	}

	const prefs = await getEmailPreferences(userId);
	const def = SEQUENCE_DEFINITIONS[sequenceKey].steps.find(
		(s) => s.emailKey === emailKey,
	);
	if (def?.requiresPreference === 'onboarding_enabled') {
		if (!canSendMarketing(prefs, 'onboarding')) {
			return { skip: true, reason: 'prefs' };
		}
	}
	if (def?.requiresPreference === 'pro_offers_enabled') {
		if (!canSendMarketing(prefs, 'pro_offers')) {
			return { skip: true, reason: 'prefs' };
		}
	}
	if (def?.skipIf === 'has_project' && (await userHasProject(userId))) {
		return { skip: true, reason: 'has_project' };
	}
	if (def?.skipIf === 'has_focus_session' && (await userHasFocusSession(userId))) {
		return { skip: true, reason: 'has_focus_session' };
	}
	if (def?.skipIf === 'is_pro' && (await userIsPro(userId))) {
		return { skip: true, reason: 'is_pro' };
	}
	return { skip: false };
}

export async function processDueSequenceSteps(options?: {
	userId?: string;
	sequenceKey?: EmailSequenceKey;
	limit?: number;
}): Promise<{ processed: number; sent: number; skipped: number }> {
	if (!shouldRunLocalSequenceRunner() && !isEmailTestMode()) {
		return { processed: 0, sent: 0, skipped: 0 };
	}

	const admin = createAdminClient();
	let query = admin
		.from('email_sequence_enrollments')
		.select('*')
		.eq('status', 'active')
		.limit(options?.limit ?? 50);

	if (options?.userId) query = query.eq('user_id', options.userId);
	if (options?.sequenceKey) query = query.eq('sequence_key', options.sequenceKey);

	const { data: enrollments, error } = await query;
	if (error) {
		console.error('[email.sequences] list enrollments failed:', error.message);
		return { processed: 0, sent: 0, skipped: 0 };
	}

	let processed = 0;
	let sent = 0;
	let skipped = 0;
	const now = Date.now();

	for (const row of (enrollments ?? []) as EnrollmentRow[]) {
		const meta = (row.metadata ?? {}) as { steps?: StepMeta[] };
		const steps = Array.isArray(meta.steps) ? [...meta.steps] : [];
		if (steps.length === 0) continue;

		let changed = false;
		for (let i = 0; i < steps.length; i++) {
			const step = steps[i];
			if (step.sentAt || step.skipped) continue;
			if (new Date(step.dueAt).getTime() > now) break;

			processed += 1;
			const gate = await shouldSkipStep(
				row.user_id,
				row.sequence_key,
				step.emailKey,
			);
			if (gate.skip) {
				steps[i] = { ...step, skipped: true, sentAt: new Date().toISOString() };
				skipped += 1;
				changed = true;
				await recordEmailEvent({
					userId: row.user_id,
					sequenceKey: row.sequence_key,
					emailKey: step.emailKey,
					eventType: 'skipped',
					metadata: { reason: gate.reason },
				});
				if (gate.reason === 'is_pro') {
					await cancelFreeMarketingSequences(row.user_id, 'became_pro_mid_sequence');
					break;
				}
				continue;
			}

			const email = await resolveUserEmail(row.user_id);
			if (!email) {
				skipped += 1;
				continue;
			}

			const firstName = await getUserFirstName(row.user_id);
			const rendered = renderEmailTemplate(step.emailKey, {
				firstName,
				userId: row.user_id,
			});

			const headers: Record<string, string> = {};
			const unsub = (
				await import('@/lib/email/unsubscribe')
			).buildUnsubscribeUrl(row.user_id);
			const prefsUrl = (
				await import('@/lib/email/unsubscribe')
			).buildPreferencesUrl(row.user_id);
			if (unsub) {
				headers['List-Unsubscribe'] = `<${unsub}>`;
				headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
			}

			const result = await sendTransactionalEmail({
				to: email,
				subject: rendered.subject,
				react: rendered.react,
				userId: row.user_id,
				emailKey: step.emailKey,
				sequenceKey: row.sequence_key,
				headers,
				tags: [
					{ name: 'sequence', value: row.sequence_key },
					{ name: 'email_key', value: step.emailKey.replace(/\./g, '_') },
				],
				metadata: { prefsUrl },
			});

			if (result.ok) {
				steps[i] = { ...step, sentAt: new Date().toISOString() };
				sent += 1;
				changed = true;
			} else {
				console.error('[email.sequences] step send failed:', result.error);
			}
			break; // one step per enrollment per cron tick
		}

		if (changed) {
			const allDone = steps.every((s) => s.sentAt || s.skipped);
			await admin
				.from('email_sequence_enrollments')
				.update({
					metadata: { ...meta, steps },
					status: allDone ? 'completed' : 'active',
					completed_at: allDone ? new Date().toISOString() : null,
				})
				.eq('id', row.id);
		}
	}

	return { processed, sent, skipped };
}

/** Enroll free users who confirmed long enough ago and are still free. */
export async function enrollEligibleFreeToProUsers(limit = 25): Promise<number> {
	const admin = createAdminClient();
	const afterDays = getFreeToProEnrollAfterDays();
	const cutoff = new Date(
		Date.now() -
			(isEmailTestMode() ? afterDays * 60_000 : afterDays * 24 * 60 * 60_000),
	).toISOString();

	const { data: prefsRows } = await admin
		.from('email_preferences')
		.select('user_id')
		.eq('pro_offers_enabled', true)
		.eq('marketing_enabled', true)
		.is('suppressed_at', null)
		.limit(200);

	let enrolled = 0;
	for (const row of prefsRows ?? []) {
		if (enrolled >= limit) break;
		const userId = row.user_id as string;
		if (await userIsPro(userId)) continue;

		const { data: existing } = await admin
			.from('email_sequence_enrollments')
			.select('id')
			.eq('user_id', userId)
			.eq('sequence_key', 'free_to_pro')
			.maybeSingle();
		if (existing) continue;

		const { data: authUser } = await admin.auth.admin.getUserById(userId);
		const confirmedAt =
			authUser.user?.email_confirmed_at || authUser.user?.created_at;
		if (!confirmedAt || confirmedAt > cutoff) continue;

		const result = await enrollInFreeToProSequence(userId);
		if (result.ok && result.created) enrolled += 1;
	}
	return enrolled;
}
