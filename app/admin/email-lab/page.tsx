'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Sheet from '@mui/joy/Sheet';
import Select from '@mui/joy/Select';
import Option from '@mui/joy/Option';
import Input from '@mui/joy/Input';
import { kronaPrimaryButtonSx, kronaSettingsPanelSx } from '@/lib/kronaStyles';

export default function AdminEmailLabPage() {
	const [templates, setTemplates] = React.useState<string[]>([]);
	const [sequences, setSequences] = React.useState<string[]>([]);
	const [events, setEvents] = React.useState<unknown[]>([]);
	const [emailKey, setEmailKey] = React.useState('');
	const [sequenceKey, setSequenceKey] = React.useState('new_user_onboarding');
	const [to, setTo] = React.useState('');
	const [userId, setUserId] = React.useState('');
	const [firstName, setFirstName] = React.useState('Amine');
	const [testMode, setTestMode] = React.useState(false);
	const [result, setResult] = React.useState<string>('');
	const [error, setError] = React.useState<string>('');

	React.useEffect(() => {
		(async () => {
			const res = await fetch('/api/admin/email-lab');
			const data = await res.json();
			if (!res.ok) {
				setError(data.error || 'Admin access required');
				return;
			}
			setTemplates(data.templates || []);
			setSequences(data.sequences || []);
			setEvents(data.events || []);
			setTestMode(Boolean(data.testMode));
			if (data.templates?.[0]) setEmailKey(data.templates[0]);
		})();
	}, []);

	async function post(action: string, extra: Record<string, unknown> = {}) {
		setError('');
		setResult('');
		const res = await fetch('/api/admin/email-lab', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				action,
				emailKey,
				sequenceKey,
				to,
				userId: userId || undefined,
				firstName,
				...extra,
			}),
		});
		const data = await res.json();
		if (!res.ok) {
			setError(data.error || 'Request failed');
			return;
		}
		setResult(JSON.stringify(data, null, 2));
		if (action !== 'send_test') {
			const refresh = await fetch('/api/admin/email-lab');
			const refreshed = await refresh.json();
			if (refresh.ok) setEvents(refreshed.events || []);
		}
	}

	return (
		<Box sx={{ maxWidth: 880, mx: 'auto', px: 2, py: 4 }}>
			<Typography level="h3" sx={{ mb: 1 }}>
				Email lab
			</Typography>
			<Typography level="body-sm" sx={{ mb: 2, opacity: 0.75 }}>
				Admin-only. Test Mode: {testMode ? 'ON' : 'OFF'}. Recipients must be on
				EMAIL_TEST_RECIPIENT_ALLOWLIST.
			</Typography>
			{error ? (
				<Typography color="danger" sx={{ mb: 2 }}>
					{error}
				</Typography>
			) : null}

			<Sheet sx={{ ...kronaSettingsPanelSx, p: 3, mb: 2 }}>
				<Typography level="title-md" sx={{ mb: 1.5 }}>
					Send test template
				</Typography>
				<Box sx={{ display: 'grid', gap: 1.5 }}>
					<Select value={emailKey} onChange={(_, v) => setEmailKey(String(v || ''))}>
						{templates.map((t) => (
							<Option key={t} value={t}>
								{t}
							</Option>
						))}
					</Select>
					<Input
						placeholder="First name"
						value={firstName}
						onChange={(e) => setFirstName(e.target.value)}
					/>
					<Input
						placeholder="To (allowlisted)"
						value={to}
						onChange={(e) => setTo(e.target.value)}
					/>
					<Button sx={kronaPrimaryButtonSx} onClick={() => post('send_test')}>
						Send test email
					</Button>
				</Box>
			</Sheet>

			<Sheet sx={{ ...kronaSettingsPanelSx, p: 3, mb: 2 }}>
				<Typography level="title-md" sx={{ mb: 1.5 }}>
					Sequences (accelerated in test mode)
				</Typography>
				<Box sx={{ display: 'grid', gap: 1.5 }}>
					<Select
						value={sequenceKey}
						onChange={(_, v) => setSequenceKey(String(v || ''))}
					>
						{sequences.map((s) => (
							<Option key={s} value={s}>
								{s}
							</Option>
						))}
					</Select>
					<Input
						placeholder="Target user id (optional, defaults to you)"
						value={userId}
						onChange={(e) => setUserId(e.target.value)}
					/>
					<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
						<Button sx={kronaPrimaryButtonSx} onClick={() => post('enroll')}>
							Enroll
						</Button>
						<Button variant="outlined" onClick={() => post('process_due')}>
							Process due steps
						</Button>
						<Button
							variant="outlined"
							color="danger"
							onClick={() => post('reset')}
						>
							Reset enrollment
						</Button>
					</Box>
				</Box>
			</Sheet>

			{result ? (
				<Sheet sx={{ ...kronaSettingsPanelSx, p: 2, mb: 2 }}>
					<pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 12 }}>
						{result}
					</pre>
				</Sheet>
			) : null}

			<Sheet sx={{ ...kronaSettingsPanelSx, p: 3 }}>
				<Typography level="title-md" sx={{ mb: 1 }}>
					Recent email events
				</Typography>
				<pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 11 }}>
					{JSON.stringify(events, null, 2)}
				</pre>
			</Sheet>
		</Box>
	);
}
