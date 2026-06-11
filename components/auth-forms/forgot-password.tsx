'use client';

import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { requestPasswordUpdate } from '@/utils/auth-helpers/server';

// Define prop type with allowEmail boolean
interface ForgotPasswordProps {
	allowEmail: boolean;
	redirectMethod: string;
	disablebutton?: boolean;
}

export default function ForgotPassword({
	allowEmail,
	redirectMethod,
	disablebutton,
}: ForgotPasswordProps) {
	const { mutate: submit, isPending } = useMutation({
		mutationFn: requestPasswordUpdate,
		onError: () => {
			toast.error('Something went wrong. Please try again.');
		},
		onSuccess: (result: { type: string; message: string }) => {
			if (result.type === 'error') {
				toast.error(result.message.toString());
			} else {
				toast.success(result.message.toString());
			}
		},
	});

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		submit(new FormData(e.currentTarget));
	};

	return (
		<div>
			<form className="mt-6" onSubmit={(e) => handleSubmit(e)}>
				<FieldGroup>
					<FieldSet>
						<Field>
							<FieldLabel>{'Email'}</FieldLabel>
							<Input
								autoCapitalize="none"
								autoComplete="email"
								disabled={isPending}
								id="email"
								name="email"
								placeholder={kronaPlaceholders.auth.email}
								required
								type="email"
							/>
						</Field>
					</FieldSet>
					<Button disabled={disablebutton} type="submit" variant="krona">
						{'Reset Password'}
					</Button>
				</FieldGroup>
			</form>
			<p className="mt-4 text-sm text-muted-foreground dark:text-muted-foreground text-center">
				{'You have your password?'}{' '}
				<Link
					className="font-medium text-primary hover:text-primary/90 dark:text-primary hover:dark:text-primary/90"
					href="/signin/password_signin"
				>
					{'Login'}
				</Link>
			</p>
		</div>
	);
}
