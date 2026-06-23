'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { isStrongPassword } from '@/lib/passwordPolicy';
import { updatePassword } from '@/utils/auth-helpers/server';
import PasswordGuidelines from '@/components/auth-forms/PasswordGuidelines';

interface UpdatePasswordProps {
	redirectMethod: string;
}

export default function UpdatePassword({
	redirectMethod,
}: UpdatePasswordProps) {
	void redirectMethod;
	const router = useRouter();
	const [password, setPassword] = React.useState('');
	const [passwordConfirm, setPasswordConfirm] = React.useState('');

	const { mutate: submit, isPending } = useMutation({
		mutationFn: updatePassword,
		onError: (error) => {
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error('Something went wrong. Please try again.');
			}
		},
		onSuccess: (result: { type: string; message: string }) => {
			if (result.type === 'error') {
				toast.error(result.message.toString());
			} else {
				toast.success(result.message.toString());
				router.push('/');
			}
		},
	});

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		submit(new FormData(e.currentTarget));
	};

	return (
		<form className="mt-6" noValidate={true} onSubmit={(e) => handleSubmit(e)}>
			<FieldGroup>
				<FieldSet>
					<Field>
						<FieldLabel>{'New Password'}</FieldLabel>
						<Input
							autoComplete="new-password"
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
					<Field>
						<FieldLabel>{'Confirm New Password'}</FieldLabel>
						<Input
							autoComplete="new-password"
							id="passwordConfirm"
							name="passwordConfirm"
							placeholder={kronaPlaceholders.auth.passwordMask}
							required
							type="password"
							value={passwordConfirm}
							onChange={(e) => setPasswordConfirm(e.target.value)}
						/>
					</Field>
				</FieldSet>
				<Button
					disabled={
						isPending ||
						!isStrongPassword(password) ||
						password !== passwordConfirm
					}
					type="submit"
					variant="krona"
				>
					{'Update Password'}
				</Button>
			</FieldGroup>
		</form>
	);
}
