import { redirect } from 'next/navigation';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { resolveBirthday } from '@/lib/profileBirthday';
import { createClient } from '@/utils/supabase/server';

export default async function ProfilePage(props: {
	searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
	const searchParams = props.searchParams ? await props.searchParams : {};
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/signin');
	}

	const { data: personal } = await supabase
		.from('personal')
		.select(
			'first_name,last_name,birthday,profession,goal,work_hours_target_daily,vacation_days,working_days',
		)
		.eq('user_id', user.id)
		.maybeSingle();

	const birthdayValue = resolveBirthday(
		personal?.birthday,
		user.user_metadata as Record<string, unknown>,
	);

	async function updateProfile(formData: FormData) {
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
		const birthday = String(formData.get('birthday') ?? '').trim();
		const job = String(formData.get('job') ?? '').trim();
		const goal = String(formData.get('goal') ?? '').trim();

		const dailyWorkHoursRaw = String(
			formData.get('daily_work_hours') ?? '',
		).trim();
		const vacationDaysRaw = String(formData.get('vacation_days') ?? '').trim();

		const parsedDailyHours = dailyWorkHoursRaw ? Number(dailyWorkHoursRaw) : null;
		const parsedVacationDays = vacationDaysRaw ? Number(vacationDaysRaw) : null;

		const workingDays = formData
			.getAll('working_days')
			.map((day) => Number(String(day)))
			.filter((day) => Number.isInteger(day) && day >= 1 && day <= 7);

		if (!firstName || !lastName || !birthday) {
			redirect('/profile?error=missing_required');
		}

		if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
			redirect('/profile?error=invalid_birth_date');
		}

		if (
			parsedDailyHours !== null &&
			(Number.isNaN(parsedDailyHours) || parsedDailyHours < 0 || parsedDailyHours > 24)
		) {
			redirect('/profile?error=invalid_daily_work_hours');
		}

		if (
			parsedVacationDays !== null &&
			(Number.isNaN(parsedVacationDays) ||
				parsedVacationDays < 0 ||
				parsedVacationDays > 366)
		) {
			redirect('/profile?error=invalid_vacation_days');
		}

		const fullName = `${firstName} ${lastName}`.trim();

		const { error: saveError } = await supabase.from('personal').upsert(
			{
				user_id: user.id,
				email_address: user.email ?? '',
				first_name: firstName,
				last_name: lastName,
				birthday,
				profession: job || null,
				goal: goal || null,
				work_hours_target_daily: parsedDailyHours ?? 0,
				vacation_days: parsedVacationDays ?? 0,
				working_days: workingDays,
			},
			{ onConflict: 'user_id' },
		);

		if (saveError) {
			redirect('/profile?error=save_failed');
		}

		await supabase.auth.updateUser({
			data: {
				full_name: fullName,
				first_name: firstName,
				last_name: lastName,
				birth_date: birthday,
				job: job || null,
				goal: goal || null,
				daily_work_hours: parsedDailyHours,
				vacation_days: parsedVacationDays,
				working_days: workingDays,
			},
		});

			const { error: legacyProfileError } = await supabase
				.from('profiles')
				.upsert(
					{
					id: user.id,
					email: user.email ?? '',
					first_name: firstName,
					last_name: lastName,
					birthday,
					full_name: fullName,
					},
					{ onConflict: 'id' },
				);
			if (legacyProfileError) {
				// Legacy table is optional; ignore failures.
			}

		redirect('/profile?saved=1');
	}

	const err =
		typeof searchParams?.error === 'string' ? searchParams.error : undefined;
	const saved = searchParams?.saved === '1';
	const selectedDays = Array.isArray(personal?.working_days)
		? (personal?.working_days as number[])
		: [];

		return (
			<div className="relative min-h-screen">
				<Background />
				<div className="krona-main-content relative z-[1]">
					<Top title="Profile" />

					<div className="mx-auto max-w-3xl px-4 pb-10 text-white sm:px-6">
					<h1 className="text-3xl font-semibold">Your profile</h1>
					<p className="mt-2 text-sm text-white/70">
						Check your account details and update them anytime.
				</p>

				{saved && (
					<p className="mt-4 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
						Profile updated successfully.
					</p>
				)}

				{err && (
					<p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">
						We could not save your profile. Please review the fields and try
						again.
					</p>
				)}

				<form
					action={updateProfile}
					className="mt-6 space-y-4 rounded-xl border border-white/15 bg-black/20 p-5 backdrop-blur-md"
				>
					<div className="grid gap-4 sm:grid-cols-2">
						<div>
							<label className="mb-1 block text-sm text-white/80" htmlFor="first_name">
								First name
							</label>
							<input
								id="first_name"
								name="first_name"
								required
								defaultValue={personal?.first_name ?? user.user_metadata.first_name ?? ''}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm text-white/80" htmlFor="last_name">
								Last name
							</label>
							<input
								id="last_name"
								name="last_name"
								required
								defaultValue={personal?.last_name ?? user.user_metadata.last_name ?? ''}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
						</div>
					</div>

					<div className="grid gap-4 sm:grid-cols-2">
						<div>
							<label className="mb-1 block text-sm text-white/80" htmlFor="email_address">
								Email
							</label>
							<input
								id="email_address"
								value={user.email ?? ''}
								readOnly
								className="w-full rounded-md border border-white/15 bg-white/5 px-3 py-2 text-white/70"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm text-white/80" htmlFor="birthday">
								Birth date
							</label>
							<input
								id="birthday"
								name="birthday"
								type="date"
								required
								defaultValue={birthdayValue}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
						</div>
					</div>

					<div>
						<label className="mb-1 block text-sm text-white/80" htmlFor="job">
							Job
						</label>
						<input
							id="job"
							name="job"
							defaultValue={personal?.profession ?? ''}
							placeholder="Designer, Developer, Marketer..."
							className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
						/>
					</div>

					<div>
						<label className="mb-1 block text-sm text-white/80" htmlFor="goal">
							Goal
						</label>
						<textarea
							id="goal"
							name="goal"
							rows={3}
							defaultValue={personal?.goal ?? ''}
							placeholder="Your main focus or goal..."
							className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
						/>
					</div>

					<div className="grid gap-4 sm:grid-cols-2">
						<div>
							<label className="mb-1 block text-sm text-white/80" htmlFor="daily_work_hours">
								Daily work hours
							</label>
							<input
								id="daily_work_hours"
								name="daily_work_hours"
								type="number"
								min={0}
								max={24}
								step="0.5"
								defaultValue={
									personal?.work_hours_target_daily != null
										? String(personal.work_hours_target_daily)
										: ''
								}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
						</div>
						<div>
							<label className="mb-1 block text-sm text-white/80" htmlFor="vacation_days">
								Vacation days
							</label>
							<input
								id="vacation_days"
								name="vacation_days"
								type="number"
								min={0}
								max={366}
								step={1}
								defaultValue={personal?.vacation_days ?? ''}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
						</div>
					</div>

					<div>
						<p className="mb-2 text-sm text-white/80">Working days</p>
						<div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
							{[
								{ value: 1, label: 'Mon' },
								{ value: 2, label: 'Tue' },
								{ value: 3, label: 'Wed' },
								{ value: 4, label: 'Thu' },
								{ value: 5, label: 'Fri' },
								{ value: 6, label: 'Sat' },
								{ value: 7, label: 'Sun' },
							].map((day) => (
								<label
									key={day.value}
									className="flex items-center gap-2 rounded-md border border-white/20 bg-black/20 px-2 py-2 text-xs"
								>
									<input
										type="checkbox"
										name="working_days"
										value={day.value}
										defaultChecked={selectedDays.includes(day.value)}
									/>
									{day.label}
								</label>
							))}
						</div>
					</div>

					<button
						type="submit"
						className="inline-flex rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90"
					>
						Save changes
					</button>
					</form>
				</div>
				</div>
			</div>
		);
	}
