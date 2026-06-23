import { supabase } from '@/lib/supabaseClient';
import { validateStrongPassword } from '@/lib/passwordPolicy';

export type ChangePasswordInput = {
	currentPassword: string;
	newPassword: string;
	confirmPassword: string;
};

export function validateChangePassword(input: ChangePasswordInput): string | null {
	const current = input.currentPassword.trim();
	const next = input.newPassword.trim();
	const confirm = input.confirmPassword.trim();

	if (!current) return 'Enter your current password.';
	if (!next) return 'Enter a new password.';
	const passwordError = validateStrongPassword(next);
	if (passwordError) return passwordError;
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
