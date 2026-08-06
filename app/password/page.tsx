'use client';

import * as React from 'react';
import { Suspense } from 'react';
import NextLink from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
	Box,
	Button,
	CssBaseline,
	CssVarsProvider,
	FormControl,
	FormLabel,
	Input,
	Typography,
	extendTheme,
} from '@mui/joy';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { PasswordPageSkeleton } from '@/components/krona/KronaPageSkeletons';
import { changePassword, validateChangePassword } from '@/lib/changePassword';
import PasswordGuidelines from '@/components/auth-forms/PasswordGuidelines';
import { isStrongPassword } from '@/lib/passwordPolicy';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import {
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	kronaSettingsInputSx,
	SETTINGS_PAGE_MAX_WIDTH,
} from '@/lib/kronaStyles';
import {
	nestedNavBackHref,
	SETTINGS_ACCOUNT_PATH,
} from '@/lib/kronaNestedNav';
import { supabase } from '@/lib/supabaseClient';

const theme = extendTheme({
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

export default function PasswordPage() {
	return (
		<Suspense fallback={<PasswordPageLoading />}>
			<PasswordPageContent />
		</Suspense>
	);
}

function PasswordPageLoading() {
	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					minHeight: '100vh',
					display: 'flex',
					flexDirection: 'column',
					position: 'relative',
					color: 'var(--krona-text)',
				}}
			>
				<Background />
				<Box sx={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>
					<Top title="Password" />
					<Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', px: { xs: '16px', md: 3 }, py: 2 }}>
						<PasswordPageSkeleton />
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}

function PasswordPageContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const backHref =
		nestedNavBackHref(searchParams.get('from')) ?? SETTINGS_ACCOUNT_PATH;
	const [currentPassword, setCurrentPassword] = React.useState('');
	const [newPassword, setNewPassword] = React.useState('');
	const [confirmPassword, setConfirmPassword] = React.useState('');
	const [formError, setFormError] = React.useState<string | null>(null);
	const [saving, setSaving] = React.useState(false);
	const [ready, setReady] = React.useState(false);

	React.useEffect(() => {
		void (async () => {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				router.replace('/login');
				return;
			}
			setReady(true);
		})();
	}, [router]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		const input = { currentPassword, newPassword, confirmPassword };
		const validationError = validateChangePassword(input);
		if (validationError) {
			setFormError(validationError);
			return;
		}

		setSaving(true);
		setFormError(null);
		const result = await changePassword(input);
		setSaving(false);

		if (!result.ok) {
			setFormError(result.message);
			showKronaError(result.message);
			return;
		}

		setCurrentPassword('');
		setNewPassword('');
		setConfirmPassword('');
		showKronaSuccess('Password updated successfully.');
		router.push(backHref);
	};

	if (!ready) {
		return (
			<CssVarsProvider theme={theme}>
				<CssBaseline />
				<Box
					sx={{
						minHeight: '100vh',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						color: 'var(--krona-text)',
					}}
				>
					<Background />
					<Typography level="body-md">Loading…</Typography>
				</Box>
			</CssVarsProvider>
		);
	}

	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					position: 'relative',
					overflow: 'hidden',
				}}
			>
				<Background />
				<Box
					className="krona-main-content"
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						position: 'relative',
						zIndex: 1,
						minWidth: 0,
						color: 'var(--krona-text)',
					}}
				>
					<Top
						title="Password"
						backAriaLabel="Back to account settings"
						onBack={() => router.push(backHref)}
					/>
					<Box
						sx={{
							flex: 1,
							px: { xs: 0, md: 4 },
							py: { xs: 3, md: 4 },
							maxWidth: SETTINGS_PAGE_MAX_WIDTH,
							mx: 'auto',
							width: '100%',
						}}
					>
						<Typography level="h3" sx={{ color: 'var(--krona-text)', mb: 1 }}>
							Change password
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', mb: 3, maxWidth: 480 }}
						>
							Enter your current password, then choose a new one. You&apos;ll stay
							signed in on this device after updating.
						</Typography>

						<Box
							component="form"
							onSubmit={(e) => void handleSubmit(e)}
							sx={{
								display: 'flex',
								flexDirection: 'column',
								gap: 2,
								maxWidth: 400,
							}}
						>
							<FormControl>
								<FormLabel>Current password</FormLabel>
								<Input
									type="password"
									autoComplete="current-password"
									placeholder={kronaPlaceholders.password.current}
									value={currentPassword}
									onChange={(e) => setCurrentPassword(e.target.value)}
									sx={{
										...kronaSettingsInputSx,
										color: 'var(--krona-text)',
										'& input': { color: 'var(--krona-text)' },
									}}
								/>
							</FormControl>

							<FormControl>
								<FormLabel>New password</FormLabel>
								<Input
									type="password"
									autoComplete="new-password"
									placeholder={kronaPlaceholders.password.new}
									value={newPassword}
									onChange={(e) => setNewPassword(e.target.value)}
									sx={{
										...kronaSettingsInputSx,
										color: 'var(--krona-text)',
										'& input': { color: 'var(--krona-text)' },
									}}
								/>
								<PasswordGuidelines password={newPassword} variant="joy" />
							</FormControl>

							<FormControl>
								<FormLabel>Confirm new password</FormLabel>
								<Input
									type="password"
									autoComplete="new-password"
									placeholder={kronaPlaceholders.password.confirm}
									value={confirmPassword}
									onChange={(e) => setConfirmPassword(e.target.value)}
									sx={{
										...kronaSettingsInputSx,
										color: 'var(--krona-text)',
										'& input': { color: 'var(--krona-text)' },
									}}
								/>
							</FormControl>

							{formError ? (
								<Typography level="body-sm" sx={{ color: '#f87171' }}>
									{formError}
								</Typography>
							) : null}

							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1 }}>
								<Button
									type="submit"
									loading={saving}
									disabled={
										!isStrongPassword(newPassword) ||
										newPassword !== confirmPassword
									}
									sx={kronaPrimaryButtonSx}
								>
									Update password
								</Button>
								<Button
									component={NextLink}
									href={backHref}
									sx={kronaSecondaryButtonSx}
								>
									Cancel
								</Button>
							</Box>
						</Box>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
