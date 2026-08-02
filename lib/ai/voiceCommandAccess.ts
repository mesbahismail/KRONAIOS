/**
 * Krona AI voice commands (mic input + spoken replies) are gated separately
 * from general Pro access while the feature is in limited rollout.
 */
const AI_VOICE_COMMANDS_ALLOWLIST = ['mesbahismailone@gmail.com'] as const;

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

/** True only for the allowlisted admin email — everyone else stays text-only. */
export function canUseAiVoiceCommands(
	email: string | null | undefined,
): boolean {
	if (!email) return false;
	const normalized = normalizeEmail(email);
	return AI_VOICE_COMMANDS_ALLOWLIST.some(
		(allowed) => allowed === normalized,
	);
}
