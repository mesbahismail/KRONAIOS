import { supabase } from '@/lib/supabaseClient';

export type ChangePasswordInput = {
	currentPassword: string;
	newPassword: string;
	confirmPassword: string;
};

const MIN_PASSWORD_LENGTH = 8;

export function validateChangePassword(input: ChangePasswordInput): string | null {
	const current = input.currentPassword.trim();
	const next = input.newPassword.trim();
	const confirm = input.confirmPassword.trim();

	if (!current) return 'Enter your current password.';
	if (!next) return 'Enter a new password.';
	if (next.length < MIN_PASSWORD_LENGTH) {
		return `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
	}
	if (next !== confirm) return 'New passwords do not match.';
	if (next === current) {
		return 'New password must be different from your current password.';
	}
	return null;
}

export async function changePassword(
	input: ChangePasswordInput,
): Promise<{ ok: true } | { ok: false; message: string }> {
	const validationError = validateChangePassword(input);
	if (validationError) return { ok: false, message: validationError };

	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user?.email) {
		return { ok: false, message: 'You must be signed in to change your password.' };
	}

	const { error: signInError } = await supabase.auth.signInWithPassword({
		email: user.email,
		password: input.currentPassword.trim(),
	});
	if (signInError) {
		return { ok: false, message: 'Current password is incorrect.' };
	}

	const { error: updateError } = await supabase.auth.updateUser({
		password: input.newPassword.trim(),
	});
	if (updateError) {
		return { ok: false, message: updateError.message };
	}

	return { ok: true };
}
