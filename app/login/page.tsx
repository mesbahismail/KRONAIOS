'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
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
import { createClient } from '@/utils/supabase/client';
import TopLanding from '@/components/TopLanding';

export default function LoginPage() {
	const router = useRouter();
	const [email, setEmail] = React.useState('');
	const [password, setPassword] = React.useState('');
	const [submitted, setSubmitted] = React.useState(false);
	const [loading, setLoading] = React.useState(false);
	const [error, setError] = React.useState('');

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
				router.push('/timer');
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
		const { error } = await supabase.auth.signInWithOAuth({
			provider: 'google',
			options: {
				redirectTo: `${window.location.origin}/auth/callback`,
			},
		});

		if (error) {
			setError(error.message);
			setLoading(false);
		}
	};

	const handleTwitterSignIn = async () => {
		setLoading(true);
		const supabase = createClient();
		const { error } = await supabase.auth.signInWithOAuth({
			provider: 'twitter',
			options: {
				redirectTo: `${window.location.origin}/auth/callback`,
			},
		});

		if (error) {
			setError(error.message);
			setLoading(false);
		}
	};

	const handleForgotPassword = async () => {
		if (!email) {
			setError('Enter your email above first');
			return;
		}
		try {
			setLoading(true);
			const supabase = createClient();
			const { error } = await supabase.auth.resetPasswordForEmail(email, {
				redirectTo: `${window.location.origin}/auth/update-password`,
			});
			if (error) {
				setError(error.message);
			} else {
				setSubmitted(true);
			}
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Failed to send reset link';
			setError(message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<Box
			sx={{
				bgcolor: '#040D13',
				minHeight: '100vh',
				position: 'relative',
				display: 'flex',
				flexDirection: 'column',
				overflow: 'hidden',
				margin: 0,
				padding: 0,
				width: '100vw',
				maxWidth: '100vw',
			}}
		>
			{/* Background Image */}
			<Box
				sx={{
					position: 'fixed',
					inset: 0,
					width: '100%',
					height: '100%',
					backgroundImage:
						'url(https://images.unsplash.com/photo-1557683316-973673baf926?w=1920&q=80)',
					backgroundSize: 'cover',
					backgroundPosition: 'center',
					backgroundRepeat: 'no-repeat',
					zIndex: 0,
					'&::after': {
						content: '""',
						position: 'absolute',
						inset: 0,
						background: 'rgba(4, 13, 19, 0.7)',
						backdropFilter: 'blur(4px)',
					},
				}}
			/>
			<TopLanding />
			<Box
				sx={{
					flex: 1,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					px: 2,
					position: 'relative',
					zIndex: 1,
					pt: 8,
				}}
			>
				<Box
					sx={{
						width: '100%',
						maxWidth: 483,
						bgcolor: 'rgba(255, 255, 255, 0.04)',
						backdropFilter: 'blur(16px)',
						WebkitBackdropFilter: 'blur(16px)',
						borderRadius: '20px',
						border: '1px solid rgba(255, 255, 255, 0.08)',
						boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
						p: 4,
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
									border: '2px solid #6366f1',
									borderRadius: '50%',
									display: 'flex',
									justifyContent: 'center',
									alignItems: 'center',
								}}
							>
								<TbCheck size={36} style={{ color: '#6366f1' }} />
							</Box>
							<Stack direction="column" spacing={1.5}>
								<Typography
									level="h2"
									fontWeight={700}
									sx={{ color: '#6366f1' }}
								>
									Check your email!
								</Typography>
								<Typography level="body-md" sx={{ color: '#fff' }}>
									We&apos;ve sent a login link to{' '}
									<strong style={{ color: '#6366f1' }}>{email}</strong>. Please
									check your inbox and click the link to access your account.
								</Typography>
								<Typography level="body-sm" sx={{ color: '#fff', mt: 2 }}>
									Didn&apos;t receive the email?{' '}
									<Link
										onClick={() => setSubmitted(false)}
										sx={{
											cursor: 'pointer',
											color: '#6366f1',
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
								fontWeight={700}
								sx={{ color: '#fff', mb: 2, textAlign: 'center' }}
							>
								Login to your account
							</Typography>

							{error && (
								<Typography level="body-sm" sx={{ color: '#ffb4b4', mb: 1 }}>
									{error}
								</Typography>
							)}

							<form onSubmit={handleSubmit}>
								<Stack spacing={1.5}>
									<FormControl>
										<FormLabel sx={{ color: '#fff' }}>Email</FormLabel>
										<Input
											type="email"
											value={email}
											onChange={(e) => setEmail(e.target.value)}
											required
										/>
									</FormControl>
									<FormControl>
										<FormLabel sx={{ color: '#fff' }}>Password</FormLabel>
										<Input
											type="password"
											value={password}
											onChange={(e) => setPassword(e.target.value)}
											required
										/>
									</FormControl>
									<Button
										type="submit"
										variant="solid"
										color="primary"
										disabled={loading}
										sx={{ mt: 1 }}
									>
										{loading ? <CircularProgress size="sm" /> : 'Login'}
									</Button>
								</Stack>
							</form>

							<Divider sx={{ my: 2 }}>
								<Typography level="body-sm" sx={{ color: '#fff' }}>
									OR
								</Typography>
							</Divider>

							<Stack direction="row" spacing={1}>
								<Button
									variant="soft"
									color="neutral"
									onClick={handleGoogleSignIn}
									startDecorator={<FcGoogle size={18} />}
									sx={{ flex: 1, color: '#fff' }}
								>
									Continue with Google
								</Button>
								<Button
									variant="soft"
									color="neutral"
									onClick={handleTwitterSignIn}
									startDecorator={<FaXTwitter size={18} />}
									sx={{ flex: 1, color: '#fff' }}
								>
									Continue with X
								</Button>
							</Stack>

							<Stack
								direction="row"
								justifyContent="space-between"
								alignItems="center"
								sx={{ mt: 2 }}
							>
								<Checkbox label="Remember me" sx={{ color: '#fff' }} />
								<Link
									onClick={handleForgotPassword}
									sx={{ cursor: 'pointer', color: '#6366f1' }}
								>
									Forgot password?
								</Link>
							</Stack>
						</>
					)}
				</Box>
			</Box>
		</Box>
	);
}
