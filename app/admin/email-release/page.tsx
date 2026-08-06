'use client';

import * as React from 'react';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Sheet from '@mui/joy/Sheet';
import Input from '@mui/joy/Input';
import Textarea from '@mui/joy/Textarea';
import Select from '@mui/joy/Select';
import Option from '@mui/joy/Option';
import { kronaPrimaryButtonSx, kronaSettingsPanelSx } from '@/lib/kronaStyles';

type Content = {
	releaseTitle: string;
	previewText: string;
	introduction: string;
	featureName: string;
	featureDescription: string;
	benefits: string;
	ctaLabel: string;
	ctaUrl: string;
	featureImageUrl: string;
	releaseNotesUrl: string;
};

const DEFAULT: Content = {
	releaseTitle: 'What’s new in Krona',
	previewText: 'A focused update to help you stay organized and get more done.',
	introduction:
		'We shipped an improvement designed to make Krona calmer and more useful in daily work.',
	featureName: 'New capability',
	featureDescription: 'A clearer way to manage your time inside Krona.',
	benefits:
		'Less friction in your daily workflow\nClearer progress at a glance\nThe same calm Krona experience you already trust',
	ctaLabel: 'See it in Krona',
	ctaUrl: 'https://www.getkrona.app/',
	featureImageUrl: '',
	releaseNotesUrl: '',
};

export default function AdminEmailReleasePage() {
	const [content, setContent] = React.useState<Content>(DEFAULT);
	const [to, setTo] = React.useState('');
	const [audience, setAudience] = React.useState('product_updates');
	const [confirmText, setConfirmText] = React.useState('');
	const [result, setResult] = React.useState('');
	const [error, setError] = React.useState('');

	function payload() {
		return {
			...content,
			benefits: content.benefits
				.split('\n')
				.map((l) => l.trim())
				.filter(Boolean),
			featureImageUrl: content.featureImageUrl || undefined,
			releaseNotesUrl: content.releaseNotesUrl || undefined,
		};
	}

	async function run(action: string, extra: Record<string, unknown> = {}) {
		setError('');
		setResult('');
		const res = await fetch('/api/admin/email-release', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				action,
				to,
				audience,
				content: payload(),
				...extra,
			}),
		});
		const data = await res.json();
		if (!res.ok) {
			setError(data.error || 'Request failed');
			return;
		}
		setResult(JSON.stringify(data, null, 2));
	}

	return (
		<Box sx={{ maxWidth: 880, mx: 'auto', px: 2, py: 4 }}>
			<Typography level="h3" sx={{ mb: 1 }}>
				Product release email
			</Typography>
			<Typography level="body-sm" sx={{ mb: 2, opacity: 0.75 }}>
				Admin-only. Manual campaigns only — never triggered by deploys.
			</Typography>
			{error ? (
				<Typography color="danger" sx={{ mb: 2 }}>
					{error}
				</Typography>
			) : null}

			<Sheet sx={{ ...kronaSettingsPanelSx, p: 3, display: 'grid', gap: 1.25 }}>
				{(
					[
						['releaseTitle', 'Release title'],
						['previewText', 'Preview text'],
						['featureName', 'Feature name'],
						['ctaLabel', 'CTA label'],
						['ctaUrl', 'CTA URL'],
						['featureImageUrl', 'Feature image URL (optional)'],
						['releaseNotesUrl', 'Release notes URL (optional)'],
					] as const
				).map(([key, label]) => (
					<Input
						key={key}
						placeholder={label}
						value={content[key]}
						onChange={(e) => setContent({ ...content, [key]: e.target.value })}
					/>
				))}
				<Textarea
					minRows={3}
					placeholder="Introduction"
					value={content.introduction}
					onChange={(e) =>
						setContent({ ...content, introduction: e.target.value })
					}
				/>
				<Textarea
					minRows={2}
					placeholder="Feature description"
					value={content.featureDescription}
					onChange={(e) =>
						setContent({ ...content, featureDescription: e.target.value })
					}
				/>
				<Textarea
					minRows={3}
					placeholder="Benefits (one per line)"
					value={content.benefits}
					onChange={(e) => setContent({ ...content, benefits: e.target.value })}
				/>

				<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
					<Button sx={kronaPrimaryButtonSx} onClick={() => run('preview')}>
						Preview subject
					</Button>
					<Input
						placeholder="Test recipient (allowlisted)"
						value={to}
						onChange={(e) => setTo(e.target.value)}
						sx={{ minWidth: 260 }}
					/>
					<Button variant="outlined" onClick={() => run('send_test')}>
						Send test
					</Button>
				</Box>

				<Typography level="title-sm" sx={{ mt: 2 }}>
					Send campaign
				</Typography>
				<Select
					value={audience}
					onChange={(_, v) => setAudience(String(v || 'product_updates'))}
				>
					<Option value="product_updates">Product updates audience</Option>
					<Option value="all_marketing">All marketing-enabled</Option>
					<Option value="admins_only">Admins only</Option>
				</Select>
				<Button variant="outlined" onClick={() => run('send_campaign', { dryRun: true, confirm: true })}>
					Dry-run count
				</Button>
				<Input
					placeholder='Type SEND to confirm live campaign'
					value={confirmText}
					onChange={(e) => setConfirmText(e.target.value)}
				/>
				<Button
					color="danger"
					disabled={confirmText !== 'SEND'}
					onClick={() =>
						run('send_campaign', { confirm: true, dryRun: false })
					}
				>
					Send campaign
				</Button>
			</Sheet>

			{result ? (
				<Sheet sx={{ ...kronaSettingsPanelSx, p: 2, mt: 2 }}>
					<pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 12 }}>
						{result}
					</pre>
				</Sheet>
			) : null}
		</Box>
	);
}
