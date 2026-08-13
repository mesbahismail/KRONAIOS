'use client';

import { useActionState, useState } from 'react';
import {
	completeProfileAction,
	type CompleteProfileState,
} from '@/app/complete-profile/actions';
import SignupBirthDateFields from '@/components/auth-forms/SignupBirthDateFields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';

type CompleteProfileFormProps = {
	firstName: string;
	lastName: string;
	emailDefault?: string;
	birthDefault: string;
	jobDefault?: string;
	countryDefault?: string;
};

export default function CompleteProfileForm({
	firstName,
	lastName,
	emailDefault = '',
	birthDefault,
	jobDefault = '',
	countryDefault = '',
}: CompleteProfileFormProps) {
	const [birthDate, setBirthDate] = useState(birthDefault);
	const [state, formAction, pending] = useActionState<
		CompleteProfileState,
		FormData
	>(completeProfileAction, {});

	return (
		<form action={formAction} className="mt-6 space-y-4">
			{state.error ? (
				<p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{state.error}
				</p>
			) : null}

			<div className="space-y-2">
				<Label htmlFor="first_name">First name</Label>
				<Input
					id="first_name"
					name="first_name"
					defaultValue={firstName}
					placeholder={kronaPlaceholders.auth.firstName}
					type="text"
					disabled={pending}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="last_name">Last name</Label>
				<Input
					id="last_name"
					name="last_name"
					defaultValue={lastName}
					placeholder={kronaPlaceholders.auth.lastName}
					type="text"
					disabled={pending}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="email">Email</Label>
				<Input
					id="email"
					name="email"
					defaultValue={emailDefault}
					placeholder={kronaPlaceholders.auth.email}
					type="email"
					autoComplete="email"
					disabled={pending}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="birth_date">Birth date</Label>
				<SignupBirthDateFields
					id="birth_date"
					name="birth_date"
					required
					value={birthDate}
					onChange={setBirthDate}
					disabled={pending}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="job">
					Job / role <span className="text-[var(--km-text-muted)]">(optional)</span>
				</Label>
				<Input
					id="job"
					name="job"
					defaultValue={jobDefault}
					placeholder="e.g. Freelance designer"
					type="text"
					disabled={pending}
				/>
			</div>

			<div className="space-y-2">
				<Label htmlFor="country">
					Country <span className="text-[var(--km-text-muted)]">(optional)</span>
				</Label>
				<Input
					id="country"
					name="country"
					defaultValue={countryDefault}
					placeholder="e.g. United States"
					type="text"
					disabled={pending}
				/>
			</div>

			<Button type="submit" variant="krona" disabled={pending || !birthDate}>
				{pending ? 'Saving…' : 'Save and continue'}
			</Button>
		</form>
	);
}
