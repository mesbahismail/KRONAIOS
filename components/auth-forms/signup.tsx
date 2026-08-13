'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import SignupBirthDateFields from '@/components/auth-forms/SignupBirthDateFields';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { isStrongPassword } from '@/lib/passwordPolicy';
import { signUpStep1 } from '@/utils/auth-helpers/server';
import { GA_SIGNUP_CONVERSION_PARAM, trackSignupConversion } from '@/lib/analytics/ga';
import { trackXLeadConversion } from '@/lib/analytics/x';
import PasswordGuidelines from '@/components/auth-forms/PasswordGuidelines';

interface SignUpProps {
	allowEmail: boolean;
	redirectMethod: string;
}

export default function SignUp(props: SignUpProps) {
	void props;
	const router = useRouter();
	const [firstName, setFirstName] = React.useState('');
	const [lastName, setLastName] = React.useState('');
	const [email, setEmail] = React.useState('');
	const [birthDate, setBirthDate] = React.useState('');
	const [password, setPassword] = React.useState('');
	const [marketingEmails, setMarketingEmails] = React.useState(true);

	const { mutate: submitStep1, isPending: isCreating } = useMutation({
		mutationFn: signUpStep1,
		onError: () => {
			toast.error('Something went wrong. Please try again.');
		},
		onSuccess: (result: {
			type: string;
			message: string;
			needsEmailVerification?: boolean;
			data?: { email: string; name: string; userId: string };
		}) => {
			if (result.type === 'error') {
				toast.error(result.message);
				return;
			}
			toast.success(result.message);

			const userId = result.data?.userId;
			const goNext = () => {
				if (result.needsEmailVerification) {
					router.push('/signin/email_verification');
					return;
				}
				router.push(`/?onboarding=1&${GA_SIGNUP_CONVERSION_PARAM}=1`);
				router.refresh();
			};

			// Wait for both pixels before navigating — leaving early drops the X Lead queue.
			let remaining = 2;
			const proceed = () => {
				remaining -= 1;
				if (remaining <= 0) goNext();
			};
			trackXLeadConversion({
				userId: userId || undefined,
				onDone: proceed,
				onFailed: proceed,
			});
			trackSignupConversion(
				result.needsEmailVerification ? 'email_pending' : 'email',
				{
					userId: userId || undefined,
					onDone: proceed,
					onFailed: proceed,
				},
			);
		},
	});

	return (
		<div>
			<form
				onSubmit={(e) => {
					e.preventDefault();
					const formData = new FormData();
					formData.set('first_name', firstName);
					formData.set('last_name', lastName);
					formData.set('email', email);
					formData.set('birth_date', birthDate);
					formData.set('password', password);
					formData.set('marketing_emails', marketingEmails ? 'true' : 'false');
					submitStep1(formData);
				}}
			>
				<FieldGroup>
					<FieldSet>
						<Field>
							<FieldLabel>{'First Name'}</FieldLabel>
							<Input
								autoCapitalize="words"
								autoComplete="given-name"
								disabled={isCreating}
								id="first_name"
								name="first_name"
								placeholder={kronaPlaceholders.auth.firstName}
								required
								type="text"
								value={firstName}
								onChange={(e) => setFirstName(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>{'Last Name'}</FieldLabel>
							<Input
								autoCapitalize="words"
								autoComplete="family-name"
								disabled={isCreating}
								id="last_name"
								name="last_name"
								placeholder={kronaPlaceholders.auth.lastName}
								required
								type="text"
								value={lastName}
								onChange={(e) => setLastName(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>{'Email'}</FieldLabel>
							<Input
								autoCapitalize="none"
								autoComplete="email"
								disabled={isCreating}
								id="email"
								name="email"
								placeholder={kronaPlaceholders.auth.email}
								required
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel>{'Birth Date'}</FieldLabel>
							<SignupBirthDateFields
								disabled={isCreating}
								id="birth_date"
								name="birth_date"
								required
								value={birthDate}
								onChange={setBirthDate}
							/>
						</Field>
						<Field>
							<FieldLabel>{'Password'}</FieldLabel>
							<Input
								autoComplete="new-password"
								disabled={isCreating}
								id="password"
								name="password"
								placeholder={kronaPlaceholders.auth.passwordMask}
								required
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
							<PasswordGuidelines password={password} />
						</Field>
						<div className="flex items-start gap-3 pt-1">
							<Checkbox
								id="marketing_emails"
								checked={marketingEmails}
								disabled={isCreating}
								onCheckedChange={(checked) =>
									setMarketingEmails(checked === true)
								}
								className="mt-0.5 border-[var(--km-border)] data-[state=checked]:border-[var(--km-accent)] data-[state=checked]:bg-[var(--km-accent)]"
							/>
							<label
								htmlFor="marketing_emails"
								className="text-xs leading-5 text-[var(--km-text-muted)] cursor-pointer"
							>
								Send me product tips, onboarding guidance, and occasional Pro
								offers. You can change this anytime in email preferences.
							</label>
						</div>
						<p className="text-xs leading-5 text-[var(--km-text-muted)]">
							By creating an account, you agree to our{' '}
							<Link
								href="/terms"
								className="font-medium text-[var(--km-text)] underline-offset-2 hover:underline"
								target="_blank"
								rel="noopener noreferrer"
							>
								Terms of Service
							</Link>{' '}
							and{' '}
							<Link
								href="/privacy"
								className="font-medium text-[var(--km-text)] underline-offset-2 hover:underline"
								target="_blank"
								rel="noopener noreferrer"
							>
								Privacy Policy
							</Link>
							.
						</p>
					</FieldSet>
					<Button
						type="submit"
						variant="krona"
						disabled={
							isCreating ||
							!firstName.trim() ||
							!lastName.trim() ||
							!email.trim() ||
							!birthDate ||
							!isStrongPassword(password)
						}
					>
						{isCreating ? 'Creating account…' : 'Create account'}
					</Button>
				</FieldGroup>
			</form>
		</div>
	);
}
