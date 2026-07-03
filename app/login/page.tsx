'use client';

import * as React from 'react';
import {
	Box,
	Input,
	Stack,
	Button,
	Typography,
	Link,
	Checkbox,
	FormControl,
	FormLabel,
	Divider,
	CircularProgress,
} from '@mui/joy';
import { FcGoogle } from 'react-icons/fc';
import { FaXTwitter } from 'react-icons/fa6';
import { TbCheck } from 'react-icons/tb';
import NextLink from 'next/link';
import { createClient } from '@/utils/supabase/client';
import AuthPageShell from '@/components/AuthPageShell';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { kronaPrimaryButtonSx } from '@/lib/kronaStyles';
import { getOAuthCallbackURL } from '@/utils/helpers';

export default function LoginPage() {
	const [email, setEmail] = React.useState('');
	const [password, setPassword] = React.useState('');
	const [submitted, setSubmitted] = React.useState(false);
	const [loading, setLoading] = React.useState(false);
	const [error, setError] = React.useState('');

	React.useEffect(() => {
		const supabase = createClient();
		void supabase.auth.getSession().then(({ data: { session } }) => {
			if (session) {
				window.location.replace('/');
			}
		});
	}, []);

	const validateEmail = (email: string) => {
		const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		return re.test(String(email).toLowerCase());
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError('');

		if (!email) {
			setError('Email is required');
			return;
		}
		if (!validateEmail(email)) {
			setError('Please enter a valid email address');
			return;
		}
		if (!password) {
			setError('Password is required');
			return;
		}

		setLoading(true);

		try {
			const supabase = createClient();
			const { data, error } = await supabase.auth.signInWithPassword({
				email,
				password,
			});

			if (error) {
				setError(error.message);
				setLoading(false);
				return;
			}

			if (data.user) {
				window.location.replace('/');
				return;
			}
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'An error occurred during login';
			setError(message);
		} finally {
			setLoading(false);
		}
	};

	const handleGoogleSignIn = async () => {
		setLoading(true);
		setError('');

		const supabase = createClient();
		const { data, error } = await supabase.auth.signInWithOAuth({
			provider: 'google',
			options: {
				redirectTo: `${getOAuthCallbackURL(window.location.origin)}?next=${encodeURIComponent('/')}`,
			},
		});

		if (error) {
			setError(error.message);
			setLoading(false);
			return;
		}

		if (data?.url) {
			window.location.assign(data.url);
			return;
		}

		setError(
			'Could not start Google sign-in. Enable Google in Supabase → Authentication → Providers and allow your callback URL under URL configuration.',
		);
		setLoading(false);
	};

	const handleTwitterSignIn = async () => {
		setLoading(true);
		const supabase = createClient();
		const { data, error } = await supabase.auth.signInWithOAuth({
			provider: 'twitter',
			options: {
				redirectTo: `${getOAuthCallbackURL(window.location.origin)}?next=${encodeURIComponent('/')}`,
			},
		});

		if (error) {
			setError(error.message);
			setLoading(false);
			return;
		}

		if (data?.url) {
			window.location.assign(data.url);
			return;
		}

		setError('Could not start Twitter sign-in. Check Supabase provider and URL configuration.');
		setLoading(false);
	};

	return (
		<AuthPageShell>
			<Box
				sx={{
					width: '100%',
					maxWidth: 483,
					flexShrink: 0,
					bgcolor: 'var(--km-surface)',
					backdropFilter: 'blur(16px)',
					WebkitBackdropFilter: 'blur(16px)',
					borderRadius: 'var(--km-radius-xl, 28px)',
					border: '1px solid var(--km-border)',
					boxShadow: 'none',
					px: { xs: '16px', sm: 4 },
					py: { xs: 4, sm: 4 },
				}}
			>
					{submitted ? (
						<Stack
							sx={{ flex: 1 }}
							direction="column"
							spacing={4}
							alignItems="center"
							textAlign="center"
						>
							<Box
								sx={{
									p: 3,
									border: '2px solid #495dfd',
									borderRadius: '50%',
									display: 'flex',
									justifyContent: 'center',
									alignItems: 'center',
								}}
							>
								<TbCheck size={36} style={{ color: '#495dfd' }} />
							</Box>
							<Stack direction="column" spacing={1.5}>
								<Typography
									level="h2"
									fontWeight={600}
									sx={{
										background: 'var(--km-gradient)',
										WebkitBackgroundClip: 'text',
										backgroundClip: 'text',
										color: 'transparent',
									}}
								>
									Check your email!
								</Typography>
								<Typography level="body-md" sx={{ color: 'var(--km-text)' }}>
									We&apos;ve sent a login link to{' '}
									<strong style={{ color: '#495dfd' }}>{email}</strong>. Please
									check your inbox and click the link to access your account.
								</Typography>
								<Typography level="body-sm" sx={{ color: 'var(--km-text-muted)', mt: 2 }}>
									Didn&apos;t receive the email?{' '}
									<Link
										onClick={() => setSubmitted(false)}
										sx={{
											cursor: 'pointer',
											color: '#495dfd',
											fontWeight: 500,
											'&:hover': { textDecoration: 'none', opacity: 0.8 },
										}}
									>
										Click to resend
									</Link>
								</Typography>
							</Stack>
						</Stack>
					) : (
						<>
							<Typography
								level="h2"
								fontWeight={600}
								sx={{ color: 'var(--km-text)', mb: 2, textAlign: 'center' }}
							>
								Login to your account
							</Typography>

							{error && (
								<Typography level="body-sm" sx={{ color: '#f87171', mb: 1 }}>
									{error}
								</Typography>
							)}

							<form onSubmit={handleSubmit}>
								<Stack spacing={1.5}>
									<FormControl>
										<FormLabel sx={{ color: 'var(--km-text-muted)' }}>Email</FormLabel>
										<Input
											type="email"
											placeholder={kronaPlaceholders.auth.email}
											value={email}
											onChange={(e) => setEmail(e.target.value)}
											required
										/>
									</FormControl>
									<FormControl>
										<FormLabel sx={{ color: 'var(--km-text-muted)' }}>Password</FormLabel>
										<Input
											type="password"
											placeholder={kronaPlaceholders.auth.password}
											value={password}
											onChange={(e) => setPassword(e.target.value)}
											required
										/>
									</FormControl>
									<Button
										type="submit"
										disabled={loading}
										fullWidth
										sx={{
											...kronaPrimaryButtonSx,
											mt: 1,
											width: '100%',
										}}
									>
										{loading ? <CircularProgress size="sm" /> : 'Login'}
									</Button>
								</Stack>
							</form>

							<Typography level="body-sm" sx={{ textAlign: 'center', mt: 2, color: 'var(--km-text-muted)' }}>
								New here?{' '}
								<Link component={NextLink} href="/signin/signup" fontWeight={600} sx={{ color: 'var(--km-text)' }}>
									Create an account
								</Link>
							</Typography>

							<Divider sx={{ my: 2, borderColor: 'var(--km-border)' }}>
								<Typography level="body-sm" sx={{ color: 'var(--km-text-muted)' }}>
									OR
								</Typography>
							</Divider>

							<Stack direction="row" spacing={1}>
								<Button
									variant="soft"
									color="neutral"
									onClick={handleGoogleSignIn}
									startDecorator={<FcGoogle size={18} />}
									sx={{
										flex: 1,
										color: 'var(--km-text)',
										bgcolor: 'var(--km-bg-elevated)',
										border: '1px solid var(--km-border)',
									}}
								>
									Google
								</Button>
								<Button
									variant="soft"
									color="neutral"
									onClick={handleTwitterSignIn}
									startDecorator={<FaXTwitter size={18} />}
									sx={{
										flex: 1,
										color: 'var(--km-text)',
										bgcolor: 'var(--km-bg-elevated)',
										border: '1px solid var(--km-border)',
									}}
								>
									X
								</Button>
							</Stack>

							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								sx={{ mt: 2 }}
							>
								<Checkbox label="Remember me" sx={{ color: 'var(--km-text-muted)' }} />
								<Link
									component={NextLink}
									href="/signin/forgot_password"
									sx={{ cursor: 'pointer', color: '#495dfd', fontWeight: 500 }}
								>
									Forgot password?
								</Link>
							</Stack>
						</>
					)}
			</Box>
		</AuthPageShell>
	);
}
