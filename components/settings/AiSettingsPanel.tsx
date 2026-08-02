'use client';

import * as React from 'react';
import { Box, Button, Input, Textarea, Typography } from '@mui/joy';
import KronaSwitch from '@/components/krona/KronaSwitch';
import { supabase } from '@/lib/supabaseClient';
import {
	DEFAULT_AI_ASSISTANT_NAME,
	getSpeechRecognitionCtor,
	requestMicrophoneAccess,
	resolveAssistantName,
} from '@/lib/ai/voiceWake';
import {
	loadUserAppSettings,
	saveUserAppSettings,
	type AiAssistantSettings,
} from '@/lib/userAppSettings';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import { kronaPrimaryButtonSx, kronaSettingsInputSx } from '@/lib/kronaStyles';

type AiSettingsPanelProps = {
	SettingsField: React.ComponentType<{
		label: string;
		children: React.ReactNode;
	}>;
};

export default function AiSettingsPanel({ SettingsField }: AiSettingsPanelProps) {
	const [loaded, setLoaded] = React.useState(false);
	const [saving, setSaving] = React.useState(false);
	const [userId, setUserId] = React.useState<string | null>(null);
	const [userEmail, setUserEmail] = React.useState<string | null>(null);
	const [assistantName, setAssistantName] = React.useState(DEFAULT_AI_ASSISTANT_NAME);
	const [preferences, setPreferences] = React.useState('');
	const [tone, setTone] = React.useState<'concise' | 'detailed'>('concise');
	const [voiceEnabled, setVoiceEnabled] = React.useState(true);
	const [wakeWordEnabled, setWakeWordEnabled] = React.useState(false);
	const [hintsEnabled, setHintsEnabled] = React.useState(true);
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
				setAssistantName(resolveAssistantName(ai.assistantName));
				setPreferences(ai.preferences ?? '');
				setTone(ai.tone === 'detailed' ? 'detailed' : 'concise');
				setVoiceEnabled(ai.voiceEnabled !== false);
				setWakeWordEnabled(Boolean(ai.wakeWordEnabled));
				setHintsEnabled(ai.hintsEnabled !== false);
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

	const wakeExample = `Hey ${resolveAssistantName(assistantName)}`;

	const buildAiPatch = React.useCallback(
		(overrides?: Partial<AiAssistantSettings>): AiAssistantSettings => ({
			assistantName: resolveAssistantName(assistantName),
			preferences: preferences.trim(),
			tone,
			voiceEnabled,
			wakeWordEnabled,
			hintsEnabled,
			...overrides,
		}),
		[assistantName, preferences, tone, voiceEnabled, wakeWordEnabled, hintsEnabled],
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

	const handleWakeWordToggle = React.useCallback(
		async (next: boolean) => {
			if (!next) {
				setWakeWordEnabled(false);
				const saved = await persistAiPatch(
					buildAiPatch({ wakeWordEnabled: false }),
				);
				if (saved) showKronaSuccess('Wake word off.');
				return;
			}

			if (!getSpeechRecognitionCtor()) {
				showKronaError(
					'Wake word needs Chrome, Edge, or Safari with speech recognition.',
				);
				return;
			}

			// getUserMedia must run immediately from this click (no timeouts /
			// permission-API awaits first) or the browser hides the mic prompt.
			const mic = await requestMicrophoneAccess();
			if (!mic.ok) {
				setWakeWordEnabled(false);
				showKronaError(mic.message);
				return;
			}

			const nextVoice = true;
			setVoiceEnabled(nextVoice);
			setWakeWordEnabled(true);
			const name = resolveAssistantName(assistantName);
			const saved = await persistAiPatch(
				buildAiPatch({
					voiceEnabled: nextVoice,
					wakeWordEnabled: true,
					assistantName: name,
				}),
			);
			if (saved) {
				showKronaSuccess(
					`Wake word on. Keep this tab open and say “Hey ${name}”.`,
				);
			}
		},
		[assistantName, buildAiPatch, persistAiPatch],
	);

	const handleSave = async () => {
		if (!userId) {
			showKronaError('Sign in to save AI settings.');
			return;
		}
		const name = resolveAssistantName(assistantName);
		if (name.length < 2) {
			showKronaError('Give your AI a name with at least 2 letters.');
			return;
		}
		setSaving(true);
		try {
			const intendedWake = voiceEnabled && wakeWordEnabled;
			let effectiveWake = intendedWake;

			// Mic prompt must stay tied to this Save click (no prior awaits that
			// schedule timeouts). Persist path below can await freely afterward.
			if (intendedWake) {
				const mic = await requestMicrophoneAccess();
				if (!mic.ok) {
					effectiveWake = false;
					setWakeWordEnabled(false);
					const patch = buildAiPatch({
						assistantName: name,
						wakeWordEnabled: false,
					});
					const saved = await persistAiPatch(patch);
					if (saved) showKronaError(mic.message);
					return;
				}
			}

			const patch = buildAiPatch({
				assistantName: name,
				wakeWordEnabled: effectiveWake,
			});
			const saved = await persistAiPatch(patch);
			if (!saved) return;
			setAssistantName(name);

			if (effectiveWake) {
				showKronaSuccess(
					`Saved. Say “Hey ${name}” anytime to talk to your AI.`,
				);
				return;
			}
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
				Name your assistant, set voice controls, and choose how Krona AI helps
				you.
				{hasProAccess === false
					? ' Upgrade to Pro to use chat and wake-word commands.'
					: ''}
			</Typography>

			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					gap: 1.5,
					width: '100%',
				}}
			>
				<SettingsField label="AI name">
					<Input
						value={assistantName}
						onChange={(e) => setAssistantName(e.target.value)}
						placeholder={DEFAULT_AI_ASSISTANT_NAME}
						sx={{
							...kronaSettingsInputSx,
							color: 'var(--krona-text)',
							'& input': { color: 'var(--krona-text)' },
						}}
					/>
				</SettingsField>

				<SettingsField label="Things Krona AI should remember">
					<Textarea
						minRows={4}
						value={preferences}
						onChange={(e) => setPreferences(e.target.value)}
						placeholder="e.g. Prefer morning deep work, keep routines short, protect gym time…"
						sx={{
							...kronaSettingsInputSx,
							color: 'var(--krona-text)',
							'--Textarea-focusedHighlight': 'var(--krona-surface-border)',
							'& textarea': { color: 'var(--krona-text)' },
						}}
					/>
				</SettingsField>

				<SettingsField label="Reply style">
					<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
						<Button
							size="sm"
							variant={tone === 'concise' ? 'solid' : 'outlined'}
							onClick={() => setTone('concise')}
							sx={{
								borderRadius: '999px',
								color: 'var(--krona-text)',
								border: '1px solid var(--krona-surface-border)',
								...(tone === 'concise'
									? kronaPrimaryButtonSx
									: {
											bgcolor: 'transparent',
											'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
										}),
							}}
						>
							Concise
						</Button>
						<Button
							size="sm"
							variant={tone === 'detailed' ? 'solid' : 'outlined'}
							onClick={() => setTone('detailed')}
							sx={{
								borderRadius: '999px',
								color: 'var(--krona-text)',
								border: '1px solid var(--krona-surface-border)',
								...(tone === 'detailed'
									? kronaPrimaryButtonSx
									: {
											bgcolor: 'transparent',
											'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
										}),
							}}
						>
							Detailed
						</Button>
					</Box>
				</SettingsField>

				<Box
					sx={{
						p: 2,
						bgcolor: 'rgba(255,255,255,0.04)',
						borderRadius: '20px',
						border: '1px solid rgba(255,255,255,0.1)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						gap: 2,
						width: '100%',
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

				<Box
					sx={{
						p: 2,
						bgcolor: 'rgba(255,255,255,0.04)',
						borderRadius: '20px',
						border: '1px solid rgba(255,255,255,0.1)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						gap: 2,
						width: '100%',
					}}
				>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography
							level="title-sm"
							sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
						>
							Voice commands
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}
						>
							Allow microphone input in AI chat.
						</Typography>
					</Box>
					<KronaSwitch
						checked={voiceEnabled}
						onChange={(next) => {
							setVoiceEnabled(next);
							if (!next) setWakeWordEnabled(false);
						}}
						aria-label="Voice commands"
					/>
				</Box>

				<Box
					sx={{
						p: 2,
						bgcolor: 'rgba(255,255,255,0.04)',
						borderRadius: '20px',
						border: '1px solid rgba(255,255,255,0.1)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						gap: 2,
						width: '100%',
						opacity: voiceEnabled ? 1 : 0.55,
					}}
				>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography
							level="title-sm"
							sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
						>
							Wake word
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}
						>
							Say “{wakeExample}” anytime in Krona to open AI and capture your
							command. Keep this tab open and allow the microphone.
						</Typography>
					</Box>
					<KronaSwitch
						checked={wakeWordEnabled && voiceEnabled}
						onChange={(next) => {
							void handleWakeWordToggle(next);
						}}
						disabled={!voiceEnabled}
						aria-label="Wake word"
					/>
				</Box>

				<Button
					variant="solid"
					loading={saving}
					onClick={() => void handleSave()}
					sx={{
						...kronaPrimaryButtonSx,
						alignSelf: 'flex-start',
						mt: 0.5,
					}}
				>
					Save AI settings
				</Button>
			</Box>
		</>
	);
}
