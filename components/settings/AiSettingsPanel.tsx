'use client';

import * as React from 'react';
import { Box, Button, Input, Textarea, Typography } from '@mui/joy';
import KronaSwitch from '@/components/krona/KronaSwitch';
import { supabase } from '@/lib/supabaseClient';
import {
	DEFAULT_AI_ASSISTANT_NAME,
	resolveAssistantName,
} from '@/lib/ai/voiceWake';
import {
	loadUserAppSettings,
	saveUserAppSettings,
	type AiAssistantSettings,
} from '@/lib/userAppSettings';
import { showKronaError, showKronaSuccess, showKronaToast } from '@/lib/kronaToast';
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

	const requestMicrophoneForWake = React.useCallback(async (): Promise<
		'granted' | 'denied' | 'unavailable'
	> => {
		if (typeof window === 'undefined') return 'unavailable';
		if (!window.isSecureContext) return 'unavailable';
		if (!navigator.mediaDevices?.getUserMedia) return 'unavailable';

		// Permissions API can lag after the user flips site settings in the
		// address-bar lock menu. Only trust an explicit "granted"; always verify
		// with getUserMedia otherwise (that is what actually triggers the prompt).
		let alreadyGranted = false;
		try {
			const permissions = navigator.permissions;
			if (permissions?.query) {
				const status = await permissions.query({
					name: 'microphone' as PermissionName,
				});
				alreadyGranted = status.state === 'granted';
			}
		} catch {
			/* Permissions API unavailable — fall through to getUserMedia */
		}

		if (alreadyGranted) {
			try {
				const stream = await navigator.mediaDevices.getUserMedia({
					audio: {
						echoCancellation: true,
						noiseSuppression: true,
					},
				});
				stream.getTracks().forEach((track) => track.stop());
				return 'granted';
			} catch {
				// Site setting says granted but OS or hardware blocked access.
			}
		} else {
			showKronaToast(
				'Your browser will ask to use the microphone — tap Allow.',
				{ duration: 7000 },
			);
			await new Promise<void>((resolve) => {
				window.setTimeout(resolve, 150);
			});
		}

		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
				},
			});
			stream.getTracks().forEach((track) => track.stop());
			return 'granted';
		} catch (err) {
			const errName =
				err && typeof err === 'object' && 'name' in err
					? String((err as { name?: string }).name)
					: '';
			if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
				return 'denied';
			}
			return 'unavailable';
		}
	}, []);

	const handleWakeWordToggle = React.useCallback(
		async (next: boolean) => {
			if (!next) {
				setWakeWordEnabled(false);
				return;
			}
			if (!voiceEnabled) {
				setVoiceEnabled(true);
			}
			const mic = await requestMicrophoneForWake();
			if (mic === 'granted') {
				setWakeWordEnabled(true);
				showKronaSuccess('Wake word on. Keep this tab open and say the wake phrase anytime.');
				return;
			}
			setWakeWordEnabled(false);
			if (mic === 'denied') {
				showKronaError(
					'Microphone access was denied. In the address bar lock icon, set Microphone to Allow. On Mac also check System Settings → Privacy & Security → Microphone for your browser, then try again.',
				);
				return;
			}
			showKronaError('This browser cannot access the microphone for wake word.');
		},
		[requestMicrophoneForWake, voiceEnabled],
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
			let micStatus: 'granted' | 'denied' | 'unavailable' | 'skipped' =
				'skipped';

			// Ask for mic before enabling wake listening, so the browser prompt shows.
			if (intendedWake) {
				micStatus = await requestMicrophoneForWake();
				if (micStatus !== 'granted') {
					effectiveWake = false;
					setWakeWordEnabled(false);
				}
			}

			const patch: AiAssistantSettings = {
				assistantName: name,
				preferences: preferences.trim(),
				tone,
				voiceEnabled,
				wakeWordEnabled: effectiveWake,
				hintsEnabled,
			};
			const saved = await saveUserAppSettings(userId, { ai: patch }, userEmail);
			if (!saved) {
				showKronaError('Could not save AI settings.');
				return;
			}
			setAssistantName(name);
			window.dispatchEvent(new Event('krona:ai-settings-updated'));

			if (effectiveWake) {
				showKronaSuccess(
					`Saved. Say “Hey ${name}” anytime to talk to your AI.`,
				);
				return;
			}
			if (intendedWake && micStatus === 'denied') {
				showKronaError(
					'Settings saved without wake word. Click the lock icon in the address bar → allow Microphone, then turn Wake word on again.',
				);
				return;
			}
			if (intendedWake && micStatus === 'unavailable') {
				showKronaError(
					'Settings saved without wake word — this browser cannot use the microphone.',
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
