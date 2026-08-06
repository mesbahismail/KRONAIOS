'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Sheet from '@mui/joy/Sheet';
import KronaSwitch from '@/components/krona/KronaSwitch';
import { Suspense } from 'react';
import { kronaPrimaryButtonSx, kronaSettingsPanelSx } from '@/lib/kronaStyles';

type Prefs = {
	marketing_enabled: boolean;
	product_updates_enabled: boolean;
	onboarding_enabled: boolean;
	pro_offers_enabled: boolean;
};

function EmailPreferencesInner() {
	const searchParams = useSearchParams();
	const token = searchParams.get('token') || '';
	const unsubscribed = searchParams.get('unsubscribed') === '1';
	const [prefs, setPrefs] = React.useState<Prefs | null>(null);
	const [loading, setLoading] = React.useState(true);
	const [saving, setSaving] = React.useState(false);
	const [message, setMessage] = React.useState<string | null>(
		unsubscribed ? 'You have been unsubscribed from marketing emails.' : null,
	);
	const [error, setError] = React.useState<string | null>(null);

	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			setLoading(true);
			try {
				const url = token
					? `/api/email/preferences?token=${encodeURIComponent(token)}`
					: '/api/email/preferences';
				const res = await fetch(url);
				const data = await res.json();
				if (!res.ok) {
					if (!cancelled) {
						setError(
							data.error === 'Unauthorized'
								? 'Sign in or open a valid preferences link from your email.'
								: data.error || 'Could not load preferences',
						);
					}
					return;
				}
				if (!cancelled) setPrefs(data.preferences);
			} catch {
				if (!cancelled) setError('Could not load preferences');
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [token]);

	async function save(next: Prefs, unsubscribeAll = false) {
		setSaving(true);
		setMessage(null);
		setError(null);
		try {
			const res = await fetch('/api/email/preferences', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					token: token || undefined,
					...next,
					unsubscribe_all: unsubscribeAll,
				}),
			});
			const data = await res.json();
			if (!res.ok) {
				setError(data.error || 'Save failed');
				return;
			}
			setPrefs(data.preferences);
			setMessage(unsubscribeAll ? 'Unsubscribed from marketing emails.' : 'Preferences saved.');
		} catch {
			setError('Save failed');
		} finally {
			setSaving(false);
		}
	}

	return (
		<Box
			sx={{
				minHeight: '100vh',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				px: 2,
				py: 6,
				bgcolor: 'background.body',
			}}
		>
			<Sheet sx={{ ...kronaSettingsPanelSx, width: '100%', maxWidth: 520, p: 3 }}>
				<Typography level="h3" sx={{ mb: 1 }}>
					Email preferences
				</Typography>
				<Typography level="body-sm" sx={{ mb: 2, opacity: 0.75 }}>
					Choose which Krona emails you want. Security and account emails still
					send when needed.
				</Typography>

				{loading ? (
					<Typography level="body-sm">Loading…</Typography>
				) : error && !prefs ? (
					<Typography level="body-sm" color="danger">
						{error}
					</Typography>
				) : prefs ? (
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
						{[
							{
								key: 'product_updates_enabled' as const,
								label: 'Product updates',
								hint: 'New features and release notes',
							},
							{
								key: 'onboarding_enabled' as const,
								label: 'Onboarding guidance',
								hint: 'Tips to get started in Krona',
							},
							{
								key: 'pro_offers_enabled' as const,
								label: 'Pro offers',
								hint: 'Information about Krona Pro',
							},
							{
								key: 'marketing_enabled' as const,
								label: 'General marketing',
								hint: 'Master switch for non-essential mail',
							},
						].map((item) => (
							<Box
								key={item.key}
								sx={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									gap: 2,
								}}
							>
								<Box>
									<Typography level="title-sm">{item.label}</Typography>
									<Typography level="body-xs" sx={{ opacity: 0.7 }}>
										{item.hint}
									</Typography>
								</Box>
								<KronaSwitch
									checked={Boolean(prefs[item.key])}
									onChange={(checked) =>
										setPrefs({ ...prefs, [item.key]: checked })
									}
								/>
							</Box>
						))}

						<Box sx={{ display: 'flex', gap: 1.5, mt: 1, flexWrap: 'wrap' }}>
							<Button
								sx={kronaPrimaryButtonSx}
								loading={saving}
								onClick={() => save(prefs)}
							>
								Save preferences
							</Button>
							<Button
								variant="outlined"
								color="neutral"
								disabled={saving}
								onClick={() => save(prefs, true)}
							>
								Unsubscribe from all marketing
							</Button>
						</Box>
					</Box>
				) : null}

				{message ? (
					<Typography level="body-sm" sx={{ mt: 2 }} color="success">
						{message}
					</Typography>
				) : null}
				{error && prefs ? (
					<Typography level="body-sm" sx={{ mt: 2 }} color="danger">
						{error}
					</Typography>
				) : null}
			</Sheet>
		</Box>
	);
}

export default function EmailPreferencesPage() {
	return (
		<Suspense fallback={<Box sx={{ p: 4 }}>Loading…</Box>}>
			<EmailPreferencesInner />
		</Suspense>
	);
}
