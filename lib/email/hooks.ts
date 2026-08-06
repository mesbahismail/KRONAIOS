import 'server-only';

import {
	enrollInNewUserOnboarding,
	enrollInProOnboarding,
} from '@/lib/email/sequences';
import { ensureEmailPreferences } from '@/lib/email/preferences';

/**
 * Call once when a user has a confirmed email (signup confirm or OAuth first session).
 * Idempotent — enrollment uniqueness is enforced in the database.
 */
export function notifyUserConfirmed(userId: string): void {
	if (!userId) return;
	void (async () => {
		try {
			await ensureEmailPreferences(userId);
			const result = await enrollInNewUserOnboarding(userId);
			if (!result.ok) {
				console.warn('[email.lifecycle] onboarding enroll failed:', result.error);
			}
		} catch (err) {
			console.warn('[email.lifecycle] notifyUserConfirmed error:', err);
		}
	})();
}

/**
 * Call when Lemon Squeezy (or sync) grants paid/trialing access for the first time.
 * Cancels free sequences and enrolls Pro onboarding. Idempotent.
 */
export function notifyUserUpgradedToPro(userId: string): void {
	if (!userId) return;
	void (async () => {
		try {
			const result = await enrollInProOnboarding(userId);
			if (!result.ok) {
				console.warn('[email.lifecycle] pro enroll failed:', result.error);
			}
		} catch (err) {
			console.warn('[email.lifecycle] notifyUserUpgradedToPro error:', err);
		}
	})();
}
