'use client';

import { useActionState, useState } from 'react';
import {
	completeProfileAction,
	type CompleteProfileState,
} from '@/app/complete-profile/actions';
import KronaDatePickerInput from '@/components/krona/KronaDatePickerInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';

type CompleteProfileFormProps = {
	firstName: string;
	lastName: string;
	birthDefault: string;
};

export default function CompleteProfileForm({
	firstName,
	lastName,
	birthDefault,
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
				<Label htmlFor="birth_date">Birth date</Label>
				<KronaDatePickerInput
					id="birth_date"
					name="birth_date"
					required
					value={birthDate}
					onChange={setBirthDate}
					placeholder={kronaPlaceholders.auth.birthDate}
					disabled={pending}
				/>
			</div>

			<Button type="submit" variant="krona" disabled={pending}>
				{pending ? 'Saving…' : 'Save and continue'}
			</Button>
		</form>
	);
}
