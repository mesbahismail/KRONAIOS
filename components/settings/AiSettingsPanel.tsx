'use client';

import * as React from 'react';
import { Box, Button, Textarea, Typography } from '@mui/joy';
import { Mic } from 'lucide-react';
import KronaSwitch from '@/components/krona/KronaSwitch';
import { supabase } from '@/lib/supabaseClient';
import {
	DEFAULT_AI_ASSISTANT_NAME,
} from '@/lib/ai/voiceWake';
import { canUseAiVoiceCommands } from '@/lib/ai/voiceCommandAccess';
import {
	DEFAULT_OPENAI_TTS_VOICE,
	resolveOpenAiTtsVoice,
} from '@/lib/ai/openaiTts';
import AiVoicePicker from '@/components/ai/AiVoicePicker';
import {
	loadUserAppSettings,
	saveUserAppSettings,
	type AiAssistantSettings,
} from '@/lib/userAppSettings';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import {
	kronaPrimaryButtonSx,
	kronaSettingsInputSx,
	kronaTabBarSx,
	kronaTabButtonSx,
} from '@/lib/kronaStyles';

type AiSettingsPanelProps = {
	SettingsField: React.ComponentType<{
		label: string;
		children: React.ReactNode;
	}>;
};

export default function AiSettingsPanel({
	SettingsField,
}: AiSettingsPanelProps) {
	const [loaded, setLoaded] = React.useState(false);
	const [saving, setSaving] = React.useState(false);
	const [userId, setUserId] = React.useState<string | null>(null);
	const [userEmail, setUserEmail] = React.useState<string | null>(null);
	const [preferences, setPreferences] = React.useState('');
	const [tone, setTone] = React.useState<'concise' | 'detailed'>('concise');
	const [hintsEnabled, setHintsEnabled] = React.useState(true);
	const [voiceId, setVoiceId] = React.useState(DEFAULT_OPENAI_TTS_VOICE);
	const [hasProAccess, setHasProAccess] = React.useState<boolean | null>(null);

	React.useEffect(() => {
		void (async () => {
			try {
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) {
					setLoaded(true);
					return;
				}
				setUserId(user.id);
				setUserEmail(user.email ?? null);
				const settings = await loadUserAppSettings(user.id);
				const ai = settings.ai ?? {};
				setPreferences(ai.preferences ?? '');
				setTone(ai.tone === 'detailed' ? 'detailed' : 'concise');
				setHintsEnabled(ai.hintsEnabled !== false);
				setVoiceId(resolveOpenAiTtsVoice(ai.voiceId));
			} catch {
				/* ignore */
			} finally {
				setLoaded(true);
			}
		})();
	}, []);

	React.useEffect(() => {
		void (async () => {
			try {
				const res = await fetch('/api/subscription/status');
				if (!res.ok) {
					setHasProAccess(false);
					return;
				}
				const json = (await res.json()) as {
					hasAccess?: boolean;
					admin?: boolean;
				};
				setHasProAccess(Boolean(json.hasAccess || json.admin));
			} catch {
				setHasProAccess(false);
			}
		})();
	}, []);

	const canUseVoiceCommands = canUseAiVoiceCommands(userEmail);

	const buildAiPatch = React.useCallback(
		(overrides?: Partial<AiAssistantSettings>): AiAssistantSettings => ({
			assistantName: DEFAULT_AI_ASSISTANT_NAME,
			preferences: preferences.trim(),
			tone,
			// Wake word retired — Talk mode is entered from Krona AI only.
			voiceEnabled: false,
			wakeWordEnabled: false,
			hintsEnabled,
			voiceId: resolveOpenAiTtsVoice(voiceId),
			...overrides,
		}),
		[preferences, tone, hintsEnabled, voiceId],
	);

	const persistAiPatch = React.useCallback(
		async (patch: AiAssistantSettings): Promise<boolean> => {
			if (!userId) {
				showKronaError('Sign in to save AI settings.');
				return false;
			}
			const saved = await saveUserAppSettings(userId, { ai: patch }, userEmail);
			if (!saved) {
				showKronaError('Could not save AI settings.');
				return false;
			}
			window.dispatchEvent(new Event('krona:ai-settings-updated'));
			return true;
		},
		[userId, userEmail],
	);

	const handleSave = async () => {
		if (!userId) {
			showKronaError('Sign in to save AI settings.');
			return;
		}
		setSaving(true);
		try {
			const patch = buildAiPatch();
			const saved = await persistAiPatch(patch);
			if (!saved) return;
			showKronaSuccess('AI settings saved.');
		} finally {
			setSaving(false);
		}
	};

	if (!loaded) {
		return (
			<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
				Loading…
			</Typography>
		);
	}

	return (
		<>
			<Typography level="h4" sx={{ mb: 0.5, color: 'var(--krona-text)' }}>
				AI Configuration
			</Typography>
			<Typography
				level="body-sm"
				sx={{ color: 'var(--krona-text-muted)', mb: 2, width: '100%' }}
			>
				Choose how Krona AI helps you.
				{hasProAccess === false
					? ' Upgrade to Pro to use chat.'
					: canUseVoiceCommands
						? ' Talk mode is the waveform button in Krona AI; the mic is voice typing.'
						: ' Use the microphone in Krona AI for voice typing.'}
			</Typography>

			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					gap: 2,
					width: '100%',
					alignItems: 'stretch',
				}}
			>
				{hasProAccess !== false ? (
					<SettingsField label="Preferences">
						<Textarea
							minRows={9}
							value={preferences}
							onChange={(e) => setPreferences(e.target.value)}
							placeholder="e.g. Prefer morning deep work, keep routines short…"
							sx={{
								...kronaSettingsInputSx,
								width: '100%',
								maxWidth: { xs: '100%', md: 480 },
							}}
						/>
					</SettingsField>
				) : null}

				<SettingsField label="Reply style">
					<Box
						sx={{
							...kronaTabBarSx,
							width: '100%',
							maxWidth: { xs: '100%', md: 480 },
						}}
					>
						<Box
							component="button"
							type="button"
							onClick={() => setTone('concise')}
							sx={{
								...kronaTabButtonSx(tone === 'concise'),
								flex: '1 1 50%',
							}}
						>
							Concise
						</Box>
						<Box
							component="button"
							type="button"
							onClick={() => setTone('detailed')}
							sx={{
								...kronaTabButtonSx(tone === 'detailed'),
								flex: '1 1 50%',
							}}
						>
							Detailed
						</Box>
					</Box>
				</SettingsField>

				<Box
					sx={{
						p: 2,
						bgcolor: 'var(--krona-widget-bg)',
						borderRadius: '24px',
							border: '1px solid var(--krona-surface-border)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						gap: 2,
						width: '100%',
						maxWidth: { xs: '100%', md: 480 },
					}}
				>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography
							level="title-sm"
							sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
						>
							Daily AI tips
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}
						>
							Enable or disable proactive toaster tips (up to 3 per day).
						</Typography>
					</Box>
					<KronaSwitch
						checked={hintsEnabled}
						onChange={setHintsEnabled}
						aria-label="Daily AI tips"
					/>
				</Box>

				{canUseVoiceCommands ? (
					<Box
						sx={{
							p: 2,
							bgcolor: 'var(--krona-widget-bg)',
							borderRadius: '24px',
							border: '1px solid var(--krona-surface-border)',
							width: '100%',
							maxWidth: { xs: '100%', md: 480 },
						}}
					>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', mb: 1.5 }}
						>
							Talk mode: open Krona AI and tap the waveform when the composer is
							empty. Mic always does voice typing.
						</Typography>
						<AiVoicePicker
							value={voiceId}
							onChange={(next) => {
								setVoiceId(next);
								void persistAiPatch(buildAiPatch({ voiceId: next }));
							}}
						/>
					</Box>
				) : hasProAccess ? (
					<Box
						sx={{
							p: 2,
							bgcolor: 'var(--krona-widget-bg)',
							borderRadius: '24px',
							border: '1px solid var(--krona-surface-border)',
							display: 'flex',
							alignItems: 'flex-start',
							gap: 1.5,
							width: '100%',
							maxWidth: { xs: '100%', md: 480 },
						}}
					>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								flexShrink: 0,
								width: 36,
								height: 36,
								borderRadius: '16px',
								bgcolor: 'var(--krona-overlay-hover)',
								color: 'var(--krona-text)',
							}}
						>
							<Mic size={18} />
						</Box>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography
								level="title-sm"
								sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
							>
								Voice typing
							</Typography>
							<Typography
								level="body-sm"
								sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}
							>
								Use the microphone button inside the AI chat to dictate your
								messages instead of typing.
							</Typography>
						</Box>
					</Box>
				) : null}

				<Button
					onClick={() => void handleSave()}
					loading={saving}
					sx={{
						...kronaPrimaryButtonSx,
						alignSelf: 'flex-start',
						mt: 1,
					}}
				>
					Save AI settings
				</Button>
			</Box>
		</>
	);
}
