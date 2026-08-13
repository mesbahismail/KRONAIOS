'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
	GA_SIGNUP_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE_OPTIONS,
	SIGNUP_CONVERSION_QUERY_PARAM,
	X_LEAD_PENDING_COOKIE,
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
	const email = String(formData.get('email') ?? '').trim() || user.email?.trim() || '';
	const birthDate = parseBirthDateInput(String(formData.get('birth_date') ?? ''));
	const job = String(formData.get('job') ?? '').trim();
	const country = String(formData.get('country') ?? '').trim();

	if (!birthDate) {
		return { error: 'Please enter a valid birth date.' };
	}

	const { error: personalError } = await supabase.from('personal').upsert(
		{
			user_id: user.id,
			email_address: email,
			first_name: firstName,
			last_name: lastName,
			birthday: birthDate,
			...(job ? { profession: job } : {}),
			...(country ? { country } : {}),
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
				...(job ? { job } : {}),
				...(country ? { country } : {}),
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
	cookieStore.set(
		ONBOARDING_PENDING_COOKIE,
		'1',
		ONBOARDING_PENDING_COOKIE_OPTIONS,
	);

	const pendingSignup =
		cookieStore.get(GA_SIGNUP_PENDING_COOKIE)?.value === '1' ||
		cookieStore.get(X_LEAD_PENDING_COOKIE)?.value === '1';
	redirect(
		pendingSignup
			? `/?onboarding=1&${SIGNUP_CONVERSION_QUERY_PARAM}=1`
			: '/?onboarding=1',
	);
}
