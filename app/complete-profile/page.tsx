import { redirect } from 'next/navigation';
import { hasBirthday, resolveBirthday } from '@/lib/profileBirthday';
import { userIsAdmin } from '@/lib/admin';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { createClient } from '@/utils/supabase/server';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

	const birthDefault = resolveBirthday(
		personal?.birthday,
		user.user_metadata as Record<string, unknown>,
	);

	async function completeProfile(formData: FormData) {
		'use server';

		const supabase = await createClient();
		const {
			data: { user },
		} = await supabase.auth.getUser();

		if (!user) {
			redirect('/signin');
		}

		const firstName = String(formData.get('first_name') ?? '').trim();
		const lastName = String(formData.get('last_name') ?? '').trim();
		const birthDate = String(formData.get('birth_date') ?? '').trim();

		if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
			redirect('/complete-profile?error=invalid_birth_date');
		}

		const { error: personalError } = await supabase
			.from('personal')
			.upsert(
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
			redirect('/complete-profile?error=save_failed');
		}

		// Keep auth metadata in sync (used by triggers/audit/debugging).
		await supabase.auth.updateUser({
			data: {
				first_name: firstName,
				last_name: lastName,
				full_name: `${firstName} ${lastName}`.trim(),
				birth_date: birthDate,
			},
		});

		// Best-effort update for legacy `profiles` table if present.
			const { error: legacyProfileError } = await supabase
				.from('profiles')
				.upsert(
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
				// Legacy table is optional; ignore failures.
			}

		redirect('/subscribe');
	}

	return (
		<div className="mx-auto mt-10 w-full max-w-md rounded-xl border border-border p-6">
			<h1 className="text-2xl font-semibold">Complete your profile</h1>
			<p className="mt-2 text-sm text-muted-foreground">
				Google sign-in does not always include birthday. Add it once to continue.
			</p>

			<form action={completeProfile} className="mt-6 space-y-4">
				<div className="space-y-2">
					<Label htmlFor="first_name">First name</Label>
					<Input
						id="first_name"
						name="first_name"
						defaultValue={personal?.first_name ?? ''}
						placeholder="Jon"
						type="text"
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="last_name">Last name</Label>
					<Input
						id="last_name"
						name="last_name"
						defaultValue={personal?.last_name ?? ''}
						placeholder="Doe"
						type="text"
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="birth_date">Birth date</Label>
					<Input
						id="birth_date"
						name="birth_date"
						required
						type="date"
						defaultValue={birthDefault}
					/>
				</div>

				<Button className="w-full" type="submit">
					Save and continue
				</Button>
			</form>
		</div>
	);
}
