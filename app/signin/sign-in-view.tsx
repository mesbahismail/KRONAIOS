import { createClient } from '@/utils/supabase/server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';

import { Separator } from '@/components/ui/separator';

import {
	getAuthTypes,
	getViewTypes,
	getDefaultSignInView,
	getRedirectMethod,
} from '@/utils/auth-helpers/settings';

import EmailSignIn from '@/components/auth-forms/email-login';
import EmailVerification from '@/components/auth-forms/email-verification';
import ForgotPassword from '@/components/auth-forms/forgot-password';
import OauthSignIn from '@/components/auth-forms/oauth-login';
import PasswordSignIn from '@/components/auth-forms/password-login';
import SignUp from '@/components/auth-forms/signup';
import UpdatePassword from '@/components/auth-forms/update-password';

function firstQueryValue(
	value: string | string[] | undefined,
): string | undefined {
	if (Array.isArray(value)) return value[0];
	return value;
}

function searchParamsToQuery(
	searchParams: Record<string, string | string[] | undefined>,
): string {
	const qs = new URLSearchParams();
	for (const [key, raw] of Object.entries(searchParams)) {
		const value = firstQueryValue(raw);
		if (value != null && value !== '') qs.set(key, value);
	}
	const serialized = qs.toString();
	return serialized ? `?${serialized}` : '';
}

export default async function SignInView(props: {
	params: Promise<{ id: string }>;
	searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
	const params = await props.params;
	const searchParams = (await props.searchParams) ?? {};

	const { allowOauth, allowEmail, allowPassword } = getAuthTypes();
	const viewTypes = getViewTypes();
	const redirectMethod = getRedirectMethod();
	const query = searchParamsToQuery(searchParams);

	let viewProp: string;

	if (typeof params.id === 'string' && viewTypes.includes(params.id)) {
		viewProp = params.id;
	} else {
		const preferredSignInView =
			(await cookies()).get('preferredSignInView')?.value || null;
		viewProp = getDefaultSignInView(preferredSignInView);
		return redirect(`/signin/${viewProp}${query}`);
	}

	const supabase = await createClient();

	const {
		data: { user },
	} = await supabase.auth.getUser();

	let signUpEmail: string | null = null;
	if (!user && viewProp === 'email_verification') {
		signUpEmail = (await cookies()).get('signupEmail')?.value || null;
	}

	if (!user && viewProp === 'update_password') {
		return redirect(`/signin${query}`);
	}

	// Recovery flow signs the user in before they set a new password — do not bounce them home.
	if (user && viewProp !== 'update_password') {
		redirect('/');
	}

	return (
		<div className="w-full max-w-[33.6rem] rounded-[var(--km-radius-xl)] border border-[var(--km-border)] bg-[var(--km-surface)] px-4 py-8 sm:p-10">
			<div className="space-y-2 text-center">
				{allowPassword &&
					(viewProp === 'password_signin' ||
						viewProp === 'email_signin' ||
						viewProp === 'signup') && (
						<div className="mx-auto mb-4 flex w-[11.5rem] rounded-full border border-[var(--km-border)] bg-[var(--km-bg-elevated)] p-1">
							<Link
								href="/signin/password_signin"
								className={`flex flex-1 items-center justify-center rounded-full py-1.5 text-sm font-medium transition ${
									viewProp !== 'signup'
										? 'krona-btn-gradient text-white'
										: 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
								}`}
							>
								Login
							</Link>
							<Link
								href="/signin/signup"
								className={`flex flex-1 items-center justify-center rounded-full py-1.5 text-sm font-medium transition ${
									viewProp === 'signup'
										? 'krona-btn-gradient text-white'
										: 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
								}`}
							>
								Sign up
							</Link>
						</div>
					)}
				<h1 className="text-3xl font-semibold text-[var(--km-text)]">
					{viewProp === 'forgot_password'
						? 'Forgot your password?'
						: viewProp === 'update_password'
							? 'Update Password'
							: viewProp === 'signup'
								? 'Welcome!'
								: viewProp === 'email_verification'
									? 'Thank you for signing up!'
									: 'Welcome back!'}
				</h1>
				{viewProp === 'forgot_password' && (
					<p className="text-sm text-[var(--km-text-muted)]">
						{"Enter your email and we'll send you a code to reset the password"}
					</p>
				)}
				{viewProp === 'signup' && (
					<p className="text-sm text-[var(--km-text-muted)]">
						Create your account — you can personalize your workspace anytime in
						settings.
					</p>
				)}
				{viewProp === 'password_signin' && (
					<p className="text-sm text-[var(--km-text-muted)]">
						Sign in to your Krona workspace.
					</p>
				)}
				{viewProp === 'email_signin' && (
					<p className="text-sm text-[var(--km-text-muted)]">
						We’ll email you a magic link to sign in.
					</p>
				)}
			</div>

			{viewProp === 'email_verification' && (
				<EmailVerification signUpEmail={signUpEmail} />
			)}
			{(viewProp === 'password_signin' ||
				viewProp === 'email_signin' ||
				viewProp === 'signup') &&
				allowOauth && (
					<div>
						<OauthSignIn view={viewProp} />
						<div className="relative my-6">
							<div className="absolute inset-0 flex items-center">
								<Separator className="w-full" />
							</div>
							<div className="relative flex justify-center text-xs uppercase">
								<span className="bg-[var(--km-surface)] px-2 text-[var(--km-text-muted)]">
									or
								</span>
							</div>
						</div>
					</div>
				)}
			{viewProp === 'password_signin' && (
				<div className={allowOauth ? undefined : 'mt-6'}>
					<PasswordSignIn
						allowEmail={allowEmail}
						redirectMethod={redirectMethod}
					/>
				</div>
			)}
			{viewProp === 'email_signin' && (
				<div className={allowOauth ? undefined : 'mt-6'}>
					<EmailSignIn
						allowPassword={allowPassword}
						redirectMethod={redirectMethod}
					/>
				</div>
			)}
			{viewProp === 'forgot_password' && (
				<ForgotPassword
					allowEmail={allowEmail}
					redirectMethod={redirectMethod}
				/>
			)}
			{viewProp === 'update_password' && (
				<UpdatePassword redirectMethod={redirectMethod} />
			)}
			{viewProp === 'signup' && (
				<div className={allowOauth ? undefined : 'mt-6'}>
					<SignUp allowEmail={allowEmail} redirectMethod={redirectMethod} />
				</div>
			)}

			<p className="mt-6 text-center text-xs text-[var(--km-text-muted)]">
				By signing in, you agree to our{' '}
				<a href="/terms" className="font-medium text-[var(--km-text)] underline-offset-2 hover:underline">
					Terms of Service
				</a>{' '}
				and{' '}
				<a href="/privacy" className="font-medium text-[var(--km-text)] underline-offset-2 hover:underline">
					Privacy Policy
				</a>
				.
			</p>
		</div>
	);
}
