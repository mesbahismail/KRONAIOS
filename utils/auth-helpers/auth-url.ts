import { getAuthCallbackURL as buildAuthCallbackURL } from '@/utils/helpers';

/** Absolute callback URL for the current request (magic link, OAuth, signup confirm). */
export async function getAuthCallbackURL(): Promise<string> {
	// Always prefer the canonical production site for email/OAuth callbacks.
	// Request Host / x-forwarded-host can be a Vercel preview URL and would
	// mint sessions that do not exist on getkrona.app.
	return buildAuthCallbackURL();
}
