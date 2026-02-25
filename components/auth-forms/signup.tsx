'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { signUp } from '@/utils/auth-helpers/server';

// Define prop type with allowEmail boolean
interface SignUpProps {
	allowEmail: boolean;
	redirectMethod: string;
}

export default function SignUp(props: SignUpProps) {
	void props;
	const router = useRouter();
	const [step, setStep] = React.useState<1 | 2>(1);
	const [firstName, setFirstName] = React.useState('');
	const [lastName, setLastName] = React.useState('');
	const [email, setEmail] = React.useState('');
	const [birthDate, setBirthDate] = React.useState('');
	const [password, setPassword] = React.useState('');
	const [job, setJob] = React.useState('');
	const [dailyWorkHours, setDailyWorkHours] = React.useState('');
	const [goal, setGoal] = React.useState('');
	const [vacationDays, setVacationDays] = React.useState('');
	const [workingDays, setWorkingDays] = React.useState<number[]>([1, 2, 3, 4, 5]);

	const { mutate: submit, isPending } = useMutation({
		mutationFn: signUp,
		onError: () => {
			toast.error('Something went wrong. Please try again.');
		},
		onSuccess: async (result: {
			type: string;
			message: string;
			data?: { email: string; name: string; userId: string };
		}) => {
			if (result.type === 'error') {
				toast.error(result.message.toString());
			} else {
				toast.success(result.message.toString());
				if (result.message.toLowerCase().includes('confirmation link')) {
					router.push('/signin/email_verification');
					return;
				}
				router.push('/timer');
			}
		},
	});

	const dayOptions = [
		{ value: 1, label: 'Mon' },
		{ value: 2, label: 'Tue' },
		{ value: 3, label: 'Wed' },
		{ value: 4, label: 'Thu' },
		{ value: 5, label: 'Fri' },
		{ value: 6, label: 'Sat' },
		{ value: 7, label: 'Sun' },
	];

	const toggleWorkingDay = (day: number, checked: boolean) => {
		setWorkingDays((prev) => {
			if (checked) return Array.from(new Set([...prev, day])).sort((a, b) => a - b);
			return prev.filter((d) => d !== day);
		});
	};

	return (
		<div>
			<form
				className="mt-6"
				onSubmit={(e) => {
					e.preventDefault();
					const formData = new FormData();
					formData.set('first_name', firstName);
					formData.set('last_name', lastName);
					formData.set('email', email);
					formData.set('birth_date', birthDate);
					formData.set('password', password);
					formData.set('job', job);
					formData.set('daily_work_hours', dailyWorkHours);
					formData.set('goal', goal);
					formData.set('vacation_days', vacationDays);
					workingDays.forEach((day) => formData.append('working_days', String(day)));
					submit(formData);
				}}
			>
				<FieldGroup>
					<FieldSet>
						<p className="text-xs text-muted-foreground">
							Step {step} of 2 {step === 1 ? '(required)' : '(optional)'}
						</p>
						{step === 1 && (
							<>
								<Field>
									<FieldLabel>{'First Name'}</FieldLabel>
									<Input
										autoCapitalize="words"
										autoComplete="given-name"
										disabled={isPending}
										id="first_name"
										name="first_name"
										placeholder="Jon"
										required
										type="text"
										value={firstName}
										onChange={(e) => setFirstName(e.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Last Name'}</FieldLabel>
									<Input
										autoCapitalize="words"
										autoComplete="family-name"
										disabled={isPending}
										id="last_name"
										name="last_name"
										placeholder="Doe"
										required
										type="text"
										value={lastName}
										onChange={(e) => setLastName(e.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Email'}</FieldLabel>
									<Input
										autoCapitalize="none"
										autoComplete="email"
										disabled={isPending}
										id="email"
										name="email"
										placeholder="name@example.com"
										required
										type="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Birth Date'}</FieldLabel>
									<Input
										disabled={isPending}
										id="birth_date"
										name="birth_date"
										required
										type="date"
										value={birthDate}
										onChange={(e) => setBirthDate(e.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Password'}</FieldLabel>
									<Input
										autoComplete="new-password"
										id="password"
										name="password"
										placeholder="**************"
										required
										type="password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
									/>
								</Field>
							</>
						)}
						{step === 2 && (
							<>
								<Field>
									<FieldLabel>{'Job'}</FieldLabel>
									<Input
										disabled={isPending}
										id="job"
										name="job"
										placeholder="Designer, Developer, Marketer..."
										type="text"
										value={job}
										onChange={(e) => setJob(e.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Hours daily dedicated to work'}</FieldLabel>
									<Input
										disabled={isPending}
										id="daily_work_hours"
										name="daily_work_hours"
										min="0"
										max="24"
										step="0.5"
										type="number"
										placeholder="8"
										value={dailyWorkHours}
										onChange={(e) => setDailyWorkHours(e.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Goal'}</FieldLabel>
									<Textarea
										id="goal"
										name="goal"
										placeholder="Your main focus or goal..."
										value={goal}
										onChange={(e) => setGoal(e.target.value)}
										rows={3}
									/>
								</Field>
								<Field>
									<FieldLabel>{'Working days'}</FieldLabel>
									<div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
										{dayOptions.map((day) => (
											<Label
												key={day.value}
												htmlFor={`working_day_${day.value}`}
												className="flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs"
											>
												<Checkbox
													id={`working_day_${day.value}`}
													checked={workingDays.includes(day.value)}
													onCheckedChange={(checked) =>
														toggleWorkingDay(day.value, checked === true)
													}
												/>
												{day.label}
											</Label>
										))}
									</div>
								</Field>
								<Field>
									<FieldLabel>{'Vacation days'}</FieldLabel>
									<Input
										disabled={isPending}
										id="vacation_days"
										name="vacation_days"
										min="0"
										max="366"
										step="1"
										type="number"
										placeholder="20"
										value={vacationDays}
										onChange={(e) => setVacationDays(e.target.value)}
									/>
								</Field>
							</>
						)}
					</FieldSet>
					<div className="flex items-center gap-2">
						{step === 2 && (
							<Button
								disabled={isPending}
								type="button"
								variant="outline"
								onClick={() => setStep(1)}
							>
								{'Back'}
							</Button>
						)}
						{step === 1 ? (
							<Button
								type="button"
								disabled={
									isPending ||
									!firstName.trim() ||
									!lastName.trim() ||
									!email.trim() ||
									!birthDate ||
									!password.trim()
								}
								onClick={() => setStep(2)}
							>
								{'Next'}
							</Button>
						) : (
							<>
								<Button disabled={isPending} type="submit">
									{'Create account'}
								</Button>
								<Button disabled={isPending} type="submit" variant="ghost">
									{'Skip optional & create'}
								</Button>
							</>
						)}
					</div>
				</FieldGroup>
			</form>
		</div>
	);
}
