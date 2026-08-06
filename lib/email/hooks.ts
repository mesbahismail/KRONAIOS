import 'server-only';

import {
	enrollInNewUserOnboarding,
	enrollInProOnboarding,
} from '@/lib/email/sequences';
import { sendNewUserWelcomeEmail } from '@/lib/email/welcome';

/**
 * Call once when a user has a confirmed email (signup confirm or OAuth first session).
 * Always attempts a direct welcome send (Resend transactional), then best-effort
 * sequence enrollment when lifecycle tables exist.
 *
 * Prefer awaiting this from request handlers so serverless runtimes do not freeze mid-send.
 */
export async function notifyUserConfirmed(userId: string): Promise<void> {
	if (!userId) return;

	const welcome = await sendNewUserWelcomeEmail(userId);
	if (!welcome.ok) {
		console.warn('[email.lifecycle] welcome send failed:', welcome.error);
	}

	try {
		const result = await enrollInNewUserOnboarding(userId, {
			welcomeAlreadySent: welcome.ok,
		});
		if (!result.ok) {
			console.warn('[email.lifecycle] onboarding enroll failed:', result.error);
		}
	} catch (err) {
		// Common until `email_lifecycle` migration is applied on the project.
		console.warn('[email.lifecycle] notifyUserConfirmed enroll error:', err);
	}
}

/**
 * Call when Lemon Squeezy (or sync) grants paid/trialing access for the first time.
 * Cancels free sequences and enrolls Pro onboarding. Idempotent.
 */
export async function notifyUserUpgradedToPro(userId: string): Promise<void> {
	if (!userId) return;
	try {
		const result = await enrollInProOnboarding(userId);
		if (!result.ok) {
			console.warn('[email.lifecycle] pro enroll failed:', result.error);
		}
	} catch (err) {
		console.warn('[email.lifecycle] notifyUserUpgradedToPro error:', err);
	}
}
