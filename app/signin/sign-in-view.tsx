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

export default async function SignInView(props: {
	params: Promise<{ id: string }>;
}) {
	const params = await props.params;

	const { allowOauth, allowEmail, allowPassword } = getAuthTypes();
	const viewTypes = getViewTypes();
	const redirectMethod = getRedirectMethod();

	let viewProp: string;

	if (typeof params.id === 'string' && viewTypes.includes(params.id)) {
		viewProp = params.id;
	} else {
		const preferredSignInView =
			(await cookies()).get('preferredSignInView')?.value || null;
		viewProp = getDefaultSignInView(preferredSignInView);
		return redirect(`/signin/${viewProp}`);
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
		return redirect('/signin');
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
						<div className="mx-auto mb-4 inline-flex rounded-full border border-[var(--km-border)] bg-[var(--km-bg-elevated)] p-1">
							<Link
								href="/signin/password_signin"
								className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
									viewProp !== 'signup'
										? 'krona-btn-gradient text-white'
										: 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
								}`}
							>
								Login
							</Link>
							<Link
								href="/signin/signup"
								className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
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
						{'Already have an account?'}{' '}
						<Link href="/signin" className="font-medium text-[var(--km-text)] hover:underline">
							{'Login now'}
						</Link>
					</p>
				)}
				{viewProp === 'password_signin' && (
					<p className="text-sm text-[var(--km-text-muted)]">
						{'First time here?'}{' '}
						<Link
							href="/signin/signup"
							className="font-medium text-[var(--km-text)] hover:underline"
						>
							{'Sign up now'}
						</Link>
					</p>
				)}
				{viewProp === 'email_signin' && (
					<p className="text-sm text-[var(--km-text-muted)]">
						{
							'Enter your email and we’ll email you a magic link for a password-free sign in.'
						}
					</p>
				)}
			</div>

			{viewProp === 'email_verification' && (
				<EmailVerification signUpEmail={signUpEmail} />
			)}
			{viewProp === 'password_signin' && (
				<PasswordSignIn
					allowEmail={allowEmail}
					redirectMethod={redirectMethod}
				/>
			)}
			{viewProp === 'email_signin' && (
				<EmailSignIn
					allowPassword={allowPassword}
					redirectMethod={redirectMethod}
				/>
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
				<SignUp allowEmail={allowEmail} redirectMethod={redirectMethod} />
			)}

			{(viewProp === 'email_signin' ||
				viewProp === 'password_signin' ||
				viewProp === 'signup') &&
				allowOauth && (
					<div>
						{' '}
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
						<OauthSignIn view={viewProp} />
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
