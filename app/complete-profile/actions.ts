'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_MAX_AGE_SEC,
} from '@/lib/onboarding';
import { parseBirthDateInput } from '@/lib/profileBirthday';
import { createClient } from '@/utils/supabase/server';

export type CompleteProfileState = {
	error?: string;
};

export async function completeProfileAction(
	_prev: CompleteProfileState,
	formData: FormData,
): Promise<CompleteProfileState> {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/signin');
	}

	const firstName = String(formData.get('first_name') ?? '').trim();
	const lastName = String(formData.get('last_name') ?? '').trim();
	const birthDate = parseBirthDateInput(String(formData.get('birth_date') ?? ''));

	if (!birthDate) {
		return { error: 'Please enter a valid birth date.' };
	}

	const { error: personalError } = await supabase.from('personal').upsert(
		{
			user_id: user.id,
			email_address: user.email ?? '',
			first_name: firstName,
			last_name: lastName,
			birthday: birthDate,
		},
		{ onConflict: 'user_id' },
	);

	if (personalError) {
		console.error('[complete-profile] personal upsert failed:', personalError.message);
		return {
			error: 'Could not save your profile. Please try again.',
		};
	}

	// Best-effort metadata sync — onboarding gates on `personal.birthday`, not auth metadata.
	void supabase.auth
		.updateUser({
			data: {
				first_name: firstName,
				last_name: lastName,
				full_name: `${firstName} ${lastName}`.trim(),
				birth_date: birthDate,
			},
		})
		.catch((err) => {
			console.warn('[complete-profile] auth metadata sync failed:', err);
		});

	const { error: legacyProfileError } = await supabase.from('profiles').upsert(
		{
			id: user.id,
			email: user.email ?? '',
			first_name: firstName,
			last_name: lastName,
			birthday: birthDate,
			full_name: `${firstName} ${lastName}`.trim(),
		},
		{ onConflict: 'id' },
	);
	if (legacyProfileError) {
		/* legacy table optional */
	}

	revalidatePath('/complete-profile');
	revalidatePath('/subscribe');

	// New accounts finish profile then land on home — show get-started guide once.
	const cookieStore = await cookies();
	cookieStore.set(ONBOARDING_PENDING_COOKIE, '1', {
		path: '/',
		maxAge: ONBOARDING_PENDING_MAX_AGE_SEC,
		sameSite: 'lax',
	});

	redirect('/?onboarding=1');
}
