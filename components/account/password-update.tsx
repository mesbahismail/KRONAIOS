'use client';
import { FormEvent, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { isStrongPassword } from '@/lib/passwordPolicy';
import { updatePassword } from '@/utils/auth-helpers/server';
import PasswordGuidelines from '@/components/auth-forms/PasswordGuidelines';

export default function PasswordUpdate() {
	const formRef = useRef<HTMLFormElement>(null);
	const [password, setPassword] = useState('');
	const [passwordConfirm, setPasswordConfirm] = useState('');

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
				setPassword('');
				setPasswordConfirm('');
				if (formRef.current) {
					formRef.current.reset();
				}
			}
		},
	});

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		submit(new FormData(e.currentTarget));
	};

	return (
		<Card className="w-full">
			<CardHeader>
				<CardTitle>Password</CardTitle>
				<CardDescription>
					Fill in the form below to update your password.
				</CardDescription>
			</CardHeader>
			<CardContent className="max-w-sm">
				<form
					//noValidate={true}
					onSubmit={(e) => handleSubmit(e)}
					ref={formRef}
				>
					<FieldGroup>
						<FieldSet>
							<FieldGroup>
								<Field>
									<FieldLabel htmlFor="checkout-7j9-card-name-43j">
										New Password
									</FieldLabel>
									<Input
										autoCapitalize="none"
										autoComplete="new-password"
										autoCorrect="off"
										id="password"
										name="password"
										placeholder={kronaPlaceholders.account.newPassword}
										required
										type="password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
									/>
									<PasswordGuidelines password={password} />
								</Field>
								<Field>
									<FieldLabel htmlFor="checkout-7j9-card-name-43j">
										Confirm New Password
									</FieldLabel>
									<Input
										autoCapitalize="none"
										autoComplete="new-password"
										autoCorrect="off"
										id="passwordConfirm"
										name="passwordConfirm"
										placeholder={kronaPlaceholders.account.confirmPassword}
										required
										type="password"
										value={passwordConfirm}
										onChange={(e) => setPasswordConfirm(e.target.value)}
									/>
								</Field>
							</FieldGroup>
						</FieldSet>
						<Field orientation="horizontal">
							<Button
								color="neutral"
								disabled={
									isPending ||
									!isStrongPassword(password) ||
									password !== passwordConfirm
								}
								size="sm"
								type="submit"
							>
								{'Update Password'}
							</Button>
						</Field>
					</FieldGroup>
				</form>
			</CardContent>
		</Card>
	);
}
