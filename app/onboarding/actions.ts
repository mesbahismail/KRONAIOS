'use server';

import { createClient } from '@/utils/supabase/server';

export type OnboardingExtrasResult = {
	ok: boolean;
	error?: string;
};

/** Optional job + country collected during post-signup onboarding. */
export async function saveOnboardingExtrasAction(input: {
	job?: string;
	country?: string;
}): Promise<OnboardingExtrasResult> {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return { ok: false, error: 'Not signed in.' };
	}

	const job = (input.job ?? '').trim();
	const country = (input.country ?? '').trim();

	if (!job && !country) {
		return { ok: true };
	}

	const patch: Record<string, string> = {
		user_id: user.id,
		email_address: user.email ?? '',
	};
	if (job) patch.profession = job;
	if (country) patch.country = country;

	const { error } = await supabase.from('personal').upsert(patch, {
		onConflict: 'user_id',
	});

	if (error) {
		console.error('[onboarding] extras upsert failed:', error.message);
		return { ok: false, error: 'Could not save. You can continue anyway.' };
	}

	return { ok: true };
}
