export const PASSWORD_MIN_LENGTH = 8;

export type PasswordRule = {
	id: string;
	label: string;
	test: (password: string) => boolean;
};

export const PASSWORD_RULES: PasswordRule[] = [
	{
		id: 'length',
		label: 'At least 8 characters',
		test: (password) => password.length >= PASSWORD_MIN_LENGTH,
	},
	{
		id: 'upper',
		label: 'One uppercase letter (A–Z)',
		test: (password) => /[A-Z]/.test(password),
	},
	{
		id: 'lower',
		label: 'One lowercase letter (a–z)',
		test: (password) => /[a-z]/.test(password),
	},
	{
		id: 'number',
		label: 'One number (0–9)',
		test: (password) => /\d/.test(password),
	},
	{
		id: 'special',
		label: 'One special character (!@#$…)',
		test: (password) => /[^A-Za-z0-9]/.test(password),
	},
];

export type PasswordRuleResult = PasswordRule & { met: boolean };

export function getPasswordRuleResults(password: string): PasswordRuleResult[] {
	return PASSWORD_RULES.map((rule) => ({
		...rule,
		met: rule.test(password),
	}));
}

export function isStrongPassword(password: string): boolean {
	return PASSWORD_RULES.every((rule) => rule.test(password));
}

/** User-facing error when password fails policy; null if valid. */
export function validateStrongPassword(password: string): string | null {
	const failed = PASSWORD_RULES.filter((rule) => !rule.test(password));
	if (failed.length === 0) return null;
	return 'Choose a stronger password that meets all requirements below.';
}
