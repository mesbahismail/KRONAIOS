'use client';

import * as React from 'react';
import { Box, Button, Typography } from '@mui/joy';
import {
	OPENAI_TTS_VOICES,
	resolveOpenAiTtsVoice,
	type OpenAiTtsVoiceId,
} from '@/lib/ai/openaiTts';

const GENDER_LABEL: Record<'woman' | 'man' | 'neutral', string> = {
	woman: 'Woman',
	man: 'Man',
	neutral: 'Neutral',
};

type AiVoicePickerProps = {
	value?: string | null;
	onChange: (voiceId: OpenAiTtsVoiceId) => void;
	disabled?: boolean;
	/** Compact chips for the chat prefs strip. */
	compact?: boolean;
};

export default function AiVoicePicker({
	value,
	onChange,
	disabled = false,
	compact = false,
}: AiVoicePickerProps) {
	const selected = resolveOpenAiTtsVoice(value);

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: compact ? 0.75 : 1 }}>
			<Typography
				level="body-xs"
				sx={{ color: 'var(--krona-text-muted)', fontWeight: 600 }}
			>
				Reply voice
			</Typography>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
				{OPENAI_TTS_VOICES.map((voice) => {
					const active = voice.id === selected;
					return (
						<Button
							key={voice.id}
							size="sm"
							variant={active ? 'solid' : 'plain'}
							disabled={disabled}
							onClick={() => onChange(voice.id)}
							sx={{
								minHeight: compact ? 28 : 32,
								px: compact ? 1 : 1.25,
								borderRadius: '999px',
								fontWeight: 600,
							}}
						>
							{voice.label}
							<Typography
								component="span"
								level="body-xs"
								sx={{
									ml: 0.5,
									opacity: 0.72,
									fontWeight: 500,
									fontSize: compact ? 10 : 11,
								}}
							>
								· {GENDER_LABEL[voice.gender]}
							</Typography>
						</Button>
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
