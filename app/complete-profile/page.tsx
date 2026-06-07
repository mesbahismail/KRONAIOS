import { redirect } from 'next/navigation';
import CompleteProfileForm from '@/components/auth/CompleteProfileForm';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { createClient } from '@/utils/supabase/server';

export default async function CompleteProfilePage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/signin');
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	if (userIsAdmin({ email: access.email, role: access.role })) {
		redirect('/');
	}

	const { data: personal } = await supabase
		.from('personal')
		.select('first_name,last_name,birthday')
		.eq('user_id', user.id)
		.maybeSingle();

	if (hasBirthday(personal?.birthday, user.user_metadata as Record<string, unknown>)) {
		redirect(userHasAppAccess(access) ? '/' : '/subscribe');
	}

	const meta = user.user_metadata as Record<string, unknown> | undefined;
	const firstName =
		personal?.first_name?.trim() ||
		(typeof meta?.first_name === 'string' ? meta.first_name : '') ||
		(typeof meta?.given_name === 'string' ? meta.given_name : '');
	const lastName =
		personal?.last_name?.trim() ||
		(typeof meta?.last_name === 'string' ? meta.last_name : '') ||
		(typeof meta?.family_name === 'string' ? meta.family_name : '');
	const birthDefault = resolveBirthday(
		personal?.birthday,
		user.user_metadata as Record<string, unknown>,
	);

	return (
		<div className="mx-auto mt-10 w-full max-w-md rounded-xl border border-border p-6">
			<h1 className="text-2xl font-semibold">Complete your profile</h1>
			<p className="mt-2 text-sm text-muted-foreground">
				Google sign-in does not always include birthday. Add it once to continue.
			</p>

			<CompleteProfileForm
				firstName={firstName}
				lastName={lastName}
				birthDefault={birthDefault}
			/>
		</div>
	);
}
