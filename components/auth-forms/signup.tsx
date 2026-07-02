'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import KronaDatePickerInput from '@/components/krona/KronaDatePickerInput';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { isStrongPassword } from '@/lib/passwordPolicy';
import { signUpStep1 } from '@/utils/auth-helpers/server';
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
			if (result.needsEmailVerification) {
				router.push('/signin/email_verification');
				return;
			}
			router.push('/?onboarding=1');
			router.refresh();
		},
	});

	return (
		<div>
			<form
				className="mt-6"
				onSubmit={(e) => {
					e.preventDefault();
					const formData = new FormData();
					formData.set('first_name', firstName);
					formData.set('last_name', lastName);
					formData.set('email', email);
					formData.set('birth_date', birthDate);
					formData.set('password', password);
					submitStep1(formData);
				}}
			>
				<FieldGroup>
					<FieldSet>
						<p className="text-xs text-[var(--km-text-muted)]">
							Create your account — you can personalize your workspace anytime in
							settings.
						</p>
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
							<KronaDatePickerInput
								disabled={isCreating}
								id="birth_date"
								name="birth_date"
								required
								placeholder={kronaPlaceholders.auth.birthDate}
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
