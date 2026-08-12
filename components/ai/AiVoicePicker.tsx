'use client';

import * as React from 'react';
import { Box, IconButton, Typography } from '@mui/joy';
import { Check, Volume2 } from 'lucide-react';

import {
	OPENAI_TTS_VOICES,
	resolveOpenAiTtsVoice,
	type OpenAiTtsVoiceId,
} from '@/lib/ai/openaiTts';
import { speakAssistantReply, stopAssistantSpeech } from '@/lib/ai/voiceWake';
import {
	kronaPrimaryIconButtonSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';

const GENDER_LABEL: Record<'woman' | 'man' | 'neutral', string> = {
	woman: 'Woman',
	man: 'Man',
	neutral: 'Neutral',
};

const PREVIEW_LINE =
	'Hi, I’m your Krona reply voice. This is how I’ll sound when I speak.';

type AiVoicePickerProps = {
	value?: string | null;
	onChange: (voiceId: OpenAiTtsVoiceId) => void;
	disabled?: boolean;
	/** Compact list for the chat prefs strip. */
	compact?: boolean;
};

export default function AiVoicePicker({
	value,
	onChange,
	disabled = false,
	compact = false,
}: AiVoicePickerProps) {
	const selected = resolveOpenAiTtsVoice(value);
	const [previewingId, setPreviewingId] = React.useState<OpenAiTtsVoiceId | null>(
		null,
	);

	React.useEffect(() => {
		return () => {
			void stopAssistantSpeech({ settle: false });
		};
	}, []);

	const previewVoice = React.useCallback(
		async (voiceId: OpenAiTtsVoiceId) => {
			if (disabled) return;
			setPreviewingId(voiceId);
			try {
				await speakAssistantReply(PREVIEW_LINE, { voice: voiceId });
			} finally {
				setPreviewingId((current) => (current === voiceId ? null : current));
			}
		},
		[disabled],
	);

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				gap: compact ? 0.75 : 1,
				minWidth: 0,
			}}
		>
			<Typography
				level="body-xs"
				sx={{ color: 'var(--krona-text-muted)', fontWeight: 600 }}
			>
				Reply voice
			</Typography>
			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					gap: compact ? 0.5 : 0.75,
					minWidth: 0,
				}}
			>
				{OPENAI_TTS_VOICES.map((voice) => {
					const active = voice.id === selected;
					const previewing = previewingId === voice.id;
					return (
						<Box
							key={voice.id}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: 1,
								minWidth: 0,
								px: compact ? 0.75 : 1,
								py: compact ? 0.5 : 0.65,
								borderRadius: '12px',
								border: '1px solid',
								borderColor: active
									? 'color-mix(in srgb, var(--krona-accent, #638cff) 55%, var(--krona-surface-border))'
									: 'var(--krona-surface-border)',
								bgcolor: active
									? 'color-mix(in srgb, var(--krona-accent, #638cff) 12%, transparent)'
									: 'transparent',
							}}
						>
							<Box sx={{ flex: 1, minWidth: 0 }}>
								<Typography
									level="body-sm"
									sx={{
										color: 'var(--krona-text)',
										fontWeight: 600,
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									}}
								>
									{voice.label}
									<Typography
										component="span"
										level="body-xs"
										sx={{
											ml: 0.5,
											color: 'var(--krona-text-muted)',
											fontWeight: 500,
										}}
									>
										· {GENDER_LABEL[voice.gender]}
									</Typography>
								</Typography>
							</Box>
							<IconButton
								size="sm"
								aria-label={`Preview ${voice.label}`}
								disabled={disabled || previewingId !== null}
								onClick={() => void previewVoice(voice.id)}
								sx={{
									...kronaSecondaryIconButtonSx,
									opacity: previewing ? 0.7 : 1,
								}}
							>
								<Volume2 size={16} />
							</IconButton>
							<IconButton
								size="sm"
								aria-label={`Choose ${voice.label}`}
								aria-pressed={active}
								disabled={disabled}
								onClick={() => onChange(voice.id)}
								sx={
									active ? kronaPrimaryIconButtonSx : kronaSecondaryIconButtonSx
								}
							>
								<Check size={16} />
							</IconButton>
						</Box>
					);
				})}
			</Box>
			{!compact ? (
				<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
					Uses OpenAI ChatGPT-style speech (not robotic browser voice).
				</Typography>
			) : null}
		</Box>
	);
}
