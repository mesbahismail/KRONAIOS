'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { createClient } from '@/utils/supabase/server';
import { getURL, getErrorRedirect, getStatusRedirect, formatAuthNetworkError } from '@/utils/helpers';
import { getAuthCallbackURL } from '@/utils/auth-helpers/auth-url';
import { getAuthTypes } from '@/utils/auth-helpers/settings';
import { validateStrongPassword } from '@/lib/passwordPolicy';
import { parseBirthDateInput } from '@/lib/profileBirthday';
import { notifyNewUserSignup } from '@/lib/sendNewUserSignupEmail';
import { notifyUserConfirmed } from '@/lib/email/hooks';
import { setSignupMarketingConsent } from '@/lib/email/preferences';
import {
	ONBOARDING_PENDING_COOKIE,
	ONBOARDING_PENDING_COOKIE_OPTIONS,
	GA_SIGNUP_PENDING_COOKIE,
	GA_SIGNUP_PENDING_COOKIE_OPTIONS,
	X_LEAD_PENDING_COOKIE,
	X_LEAD_PENDING_COOKIE_OPTIONS,
} from '@/lib/onboarding';
import {
	ACQUISITION_COOKIE,
	persistAcquisitionFromCookieStore,
} from '@/lib/persistAcquisition';
import { revalidatePath } from 'next/cache';
function isValidEmail(email: string) {
	const regex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
	return regex.test(email);
}

export async function redirectToPath(path: string) {
	return redirect(path);
}

export async function SignOut(formData: FormData) {
	const pathName = String(formData.get('pathName')).trim();

	const supabase = await createClient();
	const { error } = await supabase.auth.signOut();

	if (error) {
		return getErrorRedirect(
			pathName,
			'Hmm... Something went wrong.',
			'You could not be signed out.',
		);
	}

	revalidatePath('/', 'layout');
	return '/signin';
}

export async function signInWithEmail(
	formData: FormData,
): Promise<{ message: string; type: string }> {
	const cookieStore = await cookies();
	const callbackURL = await getAuthCallbackURL();

	const email = String(formData.get('email')).trim();

	try {
		if (!isValidEmail(email)) {
			throw new Error('Invalid email address. Please try again.');
		}

		const supabase = await createClient();
		const { allowPassword } = getAuthTypes();
		const { data, error } = await supabase.auth.signInWithOtp({
			email,
			options: {
				emailRedirectTo: callbackURL,
				// Password + email: magic link signs in existing accounts only.
				shouldCreateUser: !allowPassword,
			},
		});

		if (error) {
			const msg = error.message.toLowerCase();
			if (
				msg.includes('signups not allowed') ||
				msg.includes('user not found') ||
				msg.includes('not authorized')
			) {
				throw new Error(
					allowPassword
						? 'No account found for this email. Sign up with a password first, or use the email from your existing account.'
						: 'You could not be signed in. ' + error.message,
				);
			}

			throw new Error('You could not be signed in. ' + error.message);
		} else if (data) {
			cookieStore.set('preferredSignInView', 'email_signin', { path: '/' });
			/*redirectPath = getStatusRedirect(
				'/signin/email_signin',
				'Success!',
				'Please check your email for a magic link. You may now close this tab.',
				true
			)*/

			return {
				message:
					'Please check your email for a magic link. You may now close this tab.',
				type: 'success',
			};
		} else {
			throw new Error(
				'Hmm... Something went wrong. You could not be signed in.',
			);
			/*redirectPath = getErrorRedirect(
				'/signin/email_signin',
				'Hmm... Something went wrong.',
				'You could not be signed in.'
			);*/
		}

		//return redirectPath;
	} catch (error) {
		if (error instanceof Error) {
			return { message: error.message, type: 'error' };
		} else {
			return { message: 'An unknown error occurred', type: 'error' };
		}
	}
}

export async function requestPasswordUpdate(
	formData: FormData,
): Promise<{ message: string; type: string }> {
	const callbackURL = await getAuthCallbackURL().then((url) =>
		url.replace(/\/auth\/callback$/, '/auth/reset_password'),
	);

	// Get form data
	const email = String(formData.get('email')).trim();

	const supabase = await createClient();

	try {
		const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
			redirectTo: callbackURL,
		});

		if (!isValidEmail(email)) {
			throw new Error('Invalid email address.');
		}

		if (error) {
			throw new Error(
				'Password reset email could not be sent. ' + error.message,
			);
		} else if (data) {
			return {
				message: 'Please check your email for a password reset link.',
				type: 'success',
			};
		} else {
			throw new Error('Password reset email could not be sent.');
		}
	} catch (error) {
		if (error instanceof Error) {
			return { message: error.message, type: 'error' };
		} else {
			return { message: 'An unknown error occurred', type: 'error' };
		}
	}
}

export async function signInWithPassword(
	formData: FormData,
): Promise<{ message: string; type: string }> {
	const cookieStore = await cookies();
	const email = String(formData.get('email')).trim();
	const password = String(formData.get('password')).trim();

	const supabase = await createClient();
	const { error, data } = await supabase.auth.signInWithPassword({
		email,
		password,
	});

	try {
		if (error) {
			throw new Error('Sign in failed. ' + error.message);
		} else if (data.user) {
			cookieStore.set('preferredSignInView', 'password_signin', { path: '/' });
			return { message: 'You are now signed in.', type: 'success' };
		} else {
			throw new Error('Something went wrong. You could not be signed in.');
		}
	} catch (error) {
		if (error instanceof Error) {
			return { message: error.message, type: 'error' };
		} else {
			return { message: 'An unknown error occurred', type: 'error' };
		}
	}
}

export async function signUpStep1(formData: FormData): Promise<{
	message: string;
	type: string;
	needsEmailVerification?: boolean;
	data?: { email: string; name: string; userId: string };
}> {
	const callbackURL = await getAuthCallbackURL();
	const cookieStore = await cookies();

	const firstName = String(formData.get('first_name')).trim();
	const lastName = String(formData.get('last_name')).trim();
	const email = String(formData.get('email')).trim();
	const birthDate = String(formData.get('birth_date')).trim();
	const password = String(formData.get('password')).trim();
	const marketingEmailsRaw = String(formData.get('marketing_emails') ?? 'true');
	const marketingEmails =
		marketingEmailsRaw === 'true' ||
		marketingEmailsRaw === 'on' ||
		marketingEmailsRaw === '1';

	const fullName = `${firstName} ${lastName}`.trim();

	if (!isValidEmail(email)) {
		return { type: 'error', message: 'Invalid email address.' };
	}
	if (!firstName || !lastName) {
		return { type: 'error', message: 'First name and last name are required.' };
	}
	if (!birthDate) {
		return { type: 'error', message: 'Birth date is required.' };
	}
	const normalizedBirthDate = parseBirthDateInput(birthDate);
	if (!normalizedBirthDate) {
		return { type: 'error', message: 'Birth date format is invalid.' };
	}
	const passwordError = validateStrongPassword(password);
	if (passwordError) {
		return { type: 'error', message: passwordError };
	}

	try {
		const supabase = await createClient();

		// Core metadata only — DB trigger `handle_new_krona_user` creates `public.personal` row
		const { error, data } = await supabase.auth.signUp({
			email,
			password,
			options: {
				emailRedirectTo: callbackURL,
				data: {
					full_name: fullName,
					first_name: firstName,
					last_name: lastName,
					birth_date: normalizedBirthDate,
					working_days: [1, 2, 3, 4, 5],
					marketing_emails: marketingEmails,
				},
			},
		});

		if (error) {
			const raw =
				error.message === 'Database error saving new user' ? '' : error.message;
			const mapped = raw ? formatAuthNetworkError(raw) : '';
			if (mapped && !mapped.startsWith('Cannot reach')) {
				return { type: 'error', message: `Sign up failed. ${mapped}` };
			}
			if (mapped) {
				return { type: 'error', message: mapped };
			}
			return {
				type: 'error',
				message:
					'Sign up failed. Database error while saving your profile. If this persists, contact support.',
			};
		}

		const newUserId = data.user?.id;
		if (newUserId) {
			try {
				await setSignupMarketingConsent(newUserId, marketingEmails);
			} catch (prefsErr) {
				console.warn('[signup] marketing consent persist failed:', prefsErr);
			}
			try {
				await persistAcquisitionFromCookieStore(
					newUserId,
					cookieStore.get(ACQUISITION_COOKIE)?.value,
				);
			} catch (acqErr) {
				console.warn('[signup] acquisition persist failed:', acqErr);
			}
		}

		if (data.session) {
			cookieStore.set(
				ONBOARDING_PENDING_COOKIE,
				'1',
				ONBOARDING_PENDING_COOKIE_OPTIONS,
			);
			cookieStore.set(
				GA_SIGNUP_PENDING_COOKIE,
				'1',
				GA_SIGNUP_PENDING_COOKIE_OPTIONS,
			);
			cookieStore.set(
				X_LEAD_PENDING_COOKIE,
				'1',
				X_LEAD_PENDING_COOKIE_OPTIONS,
			);
			await notifyNewUserSignup({
				userId: data.user?.id || '',
				email,
				name: fullName,
				method: 'email',
			});
			if (newUserId) {
				await notifyUserConfirmed(newUserId);
			}
			return {
				message: 'Account created. Welcome to Krona!',
				type: 'success',
				needsEmailVerification: false,
				data: { email, name: fullName, userId: data.user?.id || '' },
			};
		}

		if (
			data.user &&
			data.user.identities &&
			data.user.identities.length === 0
		) {
			return {
				type: 'error',
				message:
					'There is already an account associated with this email address. Try resetting your password.',
			};
		}

		if (data.user) {
			cookieStore.set('signupEmail', email, { path: '/' });
			cookieStore.set(
				ONBOARDING_PENDING_COOKIE,
				'1',
				ONBOARDING_PENDING_COOKIE_OPTIONS,
			);
			cookieStore.set(
				GA_SIGNUP_PENDING_COOKIE,
				'1',
				GA_SIGNUP_PENDING_COOKIE_OPTIONS,
			);
			cookieStore.set(
				X_LEAD_PENDING_COOKIE,
				'1',
				X_LEAD_PENDING_COOKIE_OPTIONS,
			);
			await notifyNewUserSignup({
				userId: data.user.id,
				email,
				name: fullName,
				method: 'email',
			});
			return {
				message:
					'Please check your email for a confirmation link. After verifying, sign in to finish setup.',
				type: 'success',
				needsEmailVerification: true,
				data: { email, name: fullName, userId: data.user.id },
			};
		}

		return {
			type: 'error',
			message: 'Something went wrong. You could not be signed up.',
		};
	} catch (error) {
		const msg = error instanceof Error ? error.message : 'An unknown error occurred';
		const mapped = formatAuthNetworkError(msg);
		if (mapped.startsWith('Cannot reach')) {
			return { type: 'error', message: mapped };
		}
		return { type: 'error', message: `Sign up failed. ${mapped}` };
	}
}

export async function completeSignUpProfile(formData: FormData): Promise<{
	message: string;
	type: string;
}> {
	const cookieStore = await cookies();

	const job = String(formData.get('job') ?? '').trim();
	const dailyWorkHoursRaw = String(formData.get('daily_work_hours') ?? '').trim();
	const goal = String(formData.get('goal') ?? '').trim();
	const vacationDaysRaw = String(formData.get('vacation_days') ?? '').trim();
	const workingDays = formData
		.getAll('working_days')
		.map((day) => Number(String(day)))
		.filter((day) => Number.isInteger(day) && day >= 1 && day <= 7);

	let dailyWorkHours = 0;
	if (dailyWorkHoursRaw) {
		const parsed = Number(dailyWorkHoursRaw);
		if (Number.isNaN(parsed) || parsed < 0 || parsed > 24) {
			return { type: 'error', message: 'Daily work hours must be between 0 and 24.' };
		}
		dailyWorkHours = parsed;
	}

	let vacationDays = 0;
	if (vacationDaysRaw) {
		const parsed = Number(vacationDaysRaw);
		if (Number.isNaN(parsed) || parsed < 0 || parsed > 366) {
			return { type: 'error', message: 'Vacation days must be between 0 and 366.' };
		}
		vacationDays = Math.round(parsed);
	}

	const workingDaysFinal =
		workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5];

	try {
		const supabase = await createClient();
		const {
			data: { user },
		} = await supabase.auth.getUser();

		if (!user) {
			return {
				type: 'error',
				message: 'You must be signed in to save your profile. Please sign in again.',
			};
		}

		const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
		const fn = String(meta.first_name ?? '').trim() || 'User';
		const ln = String(meta.last_name ?? '').trim();
		const bd =
			typeof meta.birth_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(meta.birth_date)
				? meta.birth_date
				: null;

		const row = {
			user_id: user.id,
			email_address: user.email ?? '',
			first_name: fn,
			last_name: ln,
			birthday: bd,
			profession: job || null,
			work_hours_target_daily: dailyWorkHours,
			goal: goal || null,
			working_days: workingDaysFinal,
			vacation_days: vacationDays,
		};

		const { error: personalError } = await supabase
			.from('personal')
			.upsert(row, { onConflict: 'user_id' });

		if (personalError) {
			return {
				type: 'error',
				message: `Could not save profile: ${personalError.message}`,
			};
		}

		await supabase.auth.updateUser({
			data: {
				job: job || null,
				daily_work_hours: dailyWorkHours,
				goal: goal || null,
				vacation_days: vacationDays,
				working_days: workingDaysFinal,
			},
		});

		cookieStore.delete('krona_signup_step2');
		revalidatePath('/');
		return { type: 'success', message: 'Your profile is saved. Welcome to Krona!' };
	} catch (error) {
		const msg = error instanceof Error ? error.message : 'An unknown error occurred';
		return { type: 'error', message: formatAuthNetworkError(msg) };
	}
}

export async function updateName(
	formData: FormData,
): Promise<{ message: string; type: string }> {
	const name = String(formData.get('name')).trim();

	const supabase = await createClient();

	try {
		const { error, data } = await supabase.auth.updateUser({
			data: { full_name: name },
		});

		if (error) {
			throw new Error(`Your profile could not be updated. ${error.message}`);
		} else if (data.user) {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				throw new Error(
					'Hmm... Something went wrong. Your profile could not be updated.',
				);
			}
			const { error } = await supabase
				.from('User')
				.update({
					name: name,
				})
				.eq('id', user.id);
			if (error) {
				throw new Error(
					'Hmm... Something went wrong. Your profile could not be updated.',
				);
			}
			revalidatePath('/preferences');
			return { message: 'Your profile has been updated.', type: 'success' };
		} else {
			throw new Error(
				'Hmm... Something went wrong. Your profile could not be updated.',
			);
		}
	} catch (error) {
		if (error instanceof Error) {
			return { message: error.message, type: 'error' };
		} else {
			return { message: 'An unknown error occurred', type: 'error' };
		}
	}
}

export async function updatePassword(
	formData: FormData,
): Promise<{ message: string; type: string }> {
	const password = String(formData.get('password')).trim();
	const passwordConfirm = String(formData.get('passwordConfirm')).trim();

	if (password !== passwordConfirm) {
		return {
			message: 'Your password could not be updated. Passwords do not match.',
			type: 'error',
		};
	}

	const passwordError = validateStrongPassword(password);
	if (passwordError) {
		return { type: 'error', message: passwordError };
	}

	const supabase = await createClient();

	try {
		const { error, data } = await supabase.auth.updateUser({
			password,
		});

		if (error) {
			throw new Error(`Your password could not be updated. ${error.message}`);
		} else if (data.user) {
			return { message: 'Your password has been updated.', type: 'success' };
		} else {
			throw new Error(
				'Hmm... Something went wrong. Your password could not be updated.',
			);
		}
	} catch (error) {
		if (error instanceof Error) {
			return { message: error.message, type: 'error' };
		} else {
			return { message: 'An unknown error occurred', type: 'error' };
		}
	}
}

export async function resendVerificationEmail(
	formData: FormData,
): Promise<{ message: string; type: string }> {
	const callbackURL = await getAuthCallbackURL();

	const email = String(formData.get('email')).trim();

	if (!isValidEmail(email)) {
		return { message: 'Invalid email address.', type: 'error' };
	}

	const supabase = await createClient();

	try {
		const { error } = await supabase.auth.resend({
			type: 'signup',
			email: email,
			options: {
				emailRedirectTo: callbackURL,
			},
		});
		if (error) {
			const mapped = formatAuthNetworkError(error.message);
			return {
				message: mapped || 'Verification email could not be resent. Please try again.',
				type: 'error',
			};
		}
		return {
			message: 'Verification email resent successfully.',
			type: 'success',
		};
	} catch (error) {
		if (error instanceof Error) {
			return {
				message: formatAuthNetworkError(error.message),
				type: 'error',
			};
		}
		return { message: 'An unknown error occurred', type: 'error' };
	}
}

export async function updateEmail(formData: FormData) {
	// Get form data
	const newEmail = String(formData.get('newEmail')).trim();

	// Check that the email is valid
	if (!isValidEmail(newEmail)) {
		return getErrorRedirect(
			'/account',
			'Your email could not be updated.',
			'Invalid email address.',
		);
	}

	const supabase = await createClient();

	const callbackUrl = getURL(
		getStatusRedirect('/account', 'Success!', `Your email has been updated.`),
	);

	const { error } = await supabase.auth.updateUser(
		{ email: newEmail },
		{
			emailRedirectTo: callbackUrl,
		},
	);

	if (error) {
		return getErrorRedirect(
			'/account',
			'Your email could not be updated.',
			error.message,
		);
	} else {
		return getStatusRedirect(
			'/account',
			'Confirmation emails sent.',
			`You will need to confirm the update by clicking the links sent to both the old and new email addresses.`,
		);
	}
}

export async function updateNameOld(formData: FormData) {
	// Get form data
	const fullName = String(formData.get('fullName')).trim();

	const supabase = await createClient();
	const { error, data } = await supabase.auth.updateUser({
		data: { full_name: fullName },
	});

	if (error) {
		return getErrorRedirect(
			'/account',
			'Your name could not be updated.',
			error.message,
		);
	} else if (data.user) {
		return getStatusRedirect(
			'/account',
			'Success!',
			'Your name has been updated.',
		);
	} else {
		return getErrorRedirect(
			'/account',
			'Hmm... Something went wrong.',
			'Your name could not be updated.',
		);
	}
}
