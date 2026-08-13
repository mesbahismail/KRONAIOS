import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import AuthPageShell from '@/components/AuthPageShell';
import CompleteProfileForm from '@/components/auth/CompleteProfileForm';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import {
	fetchGooglePeoplePrefill,
	splitDisplayName,
} from '@/lib/googlePeopleProfile';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
} from '@/lib/access';
import { createClient } from '@/utils/supabase/server';
import {
	GA_SIGNUP_PENDING_COOKIE,
	X_LEAD_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE_OPTIONS,
	SIGNUP_CONVERSION_QUERY_PARAM,
} from '@/lib/onboarding';
import {
	ACQUISITION_COOKIE,
	persistAcquisitionFromCookieStore,
} from '@/lib/persistAcquisition';

export default async function CompleteProfilePage({
	searchParams,
}: {
	searchParams: Promise<{ ga_signup?: string }>;
}) {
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

	const cookieStore = await cookies();
	await persistAcquisitionFromCookieStore(
		user.id,
		cookieStore.get(ACQUISITION_COOKIE)?.value,
	);

	const { data: personal } = await supabase
		.from('personal')
		.select('first_name,last_name,email_address,birthday,profession,country')
		.eq('user_id', user.id)
		.maybeSingle();

	const {
		data: { session },
	} = await supabase.auth.getSession();
	const isGoogle =
		user.app_metadata?.provider === 'google' ||
		user.identities?.some((identity) => identity.provider === 'google');
	const googlePrefill =
		isGoogle && session?.provider_token
			? await fetchGooglePeoplePrefill(session.provider_token)
			: null;

	if (hasBirthday(personal?.birthday, user.user_metadata as Record<string, unknown>)) {
		cookieStore.set(
			ONBOARDING_PENDING_COOKIE,
			'1',
			ONBOARDING_PENDING_COOKIE_OPTIONS,
		);
		const params = await searchParams;
		const pendingSignup =
			params?.ga_signup === '1' ||
			cookieStore.get(GA_SIGNUP_PENDING_COOKIE)?.value === '1' ||
			cookieStore.get(X_LEAD_PENDING_COOKIE)?.value === '1';
		redirect(
			pendingSignup
				? `/?onboarding=1&${SIGNUP_CONVERSION_QUERY_PARAM}=1`
				: '/?onboarding=1',
		);
	}

	const meta = user.user_metadata as Record<string, unknown> | undefined;
	const fromFullName = splitDisplayName(
		typeof meta?.full_name === 'string'
			? meta.full_name
			: typeof meta?.name === 'string'
				? meta.name
				: '',
	);
	const firstName =
		personal?.first_name?.trim() ||
		googlePrefill?.firstName ||
		(typeof meta?.first_name === 'string' ? meta.first_name : '') ||
		(typeof meta?.given_name === 'string' ? meta.given_name : '') ||
		fromFullName.first;
	const lastName =
		personal?.last_name?.trim() ||
		googlePrefill?.lastName ||
		(typeof meta?.last_name === 'string' ? meta.last_name : '') ||
		(typeof meta?.family_name === 'string' ? meta.family_name : '') ||
		fromFullName.last;
	const emailDefault =
		personal?.email_address?.trim() ||
		googlePrefill?.email ||
		user.email?.trim() ||
		(typeof meta?.email === 'string' ? meta.email : '') ||
		'';
	const birthDefault =
		resolveBirthday(
			personal?.birthday,
			user.user_metadata as Record<string, unknown>,
		) || googlePrefill?.birthDate || '';
	const jobDefault =
		personal?.profession?.trim() ||
		googlePrefill?.job ||
		(typeof meta?.job === 'string' ? meta.job : '') ||
		(typeof meta?.profession === 'string' ? meta.profession : '') ||
		'';
	const countryDefault = personal?.country?.trim() || '';

	return (
		<AuthPageShell>
			<div className="w-full max-w-md rounded-[var(--km-radius-xl)] border border-[var(--km-border)] bg-[var(--km-surface)] px-4 py-8 sm:p-10">
				<h1 className="text-2xl font-semibold text-[var(--km-text)]">
					Complete your profile
				</h1>
				<p className="mt-2 text-sm text-[var(--km-text-muted)]">
					{isGoogle
						? 'We filled what Google shared. You can change anything before continuing. Birthday is required; job and country are optional.'
						: 'Add your birthday once to continue. Job and country are optional.'}
				</p>

				<CompleteProfileForm
					firstName={firstName}
					lastName={lastName}
					emailDefault={emailDefault}
					birthDefault={birthDefault}
					jobDefault={jobDefault}
					countryDefault={countryDefault}
				/>
			</div>
		</AuthPageShell>
	);
}
