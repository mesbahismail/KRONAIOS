'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Background from '@/components/Background';
import Top from '@/components/Top';
import ChallengesApp from '@/components/challenges/ChallengesApp';
import { DAILY_CHALLENGES_NAME } from '@/lib/challenges';
import { KRONA_JOY_PRIMARY } from '@/lib/kronaAccent';

const theme = extendTheme({
	colorSchemes: {
		light: { palette: { primary: KRONA_JOY_PRIMARY } },
		dark: { palette: { primary: KRONA_JOY_PRIMARY } },
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

function ChallengesPageContent() {
	return (
		<Box
			sx={{
				display: 'flex',
				minHeight: '100dvh',
				height: '100dvh',
				position: 'relative',
				overflow: 'hidden',
			}}
		>
			<Background />
			<Box
				className="krona-main-content krona-challenges-page"
				sx={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					position: 'relative',
					zIndex: 1,
					minWidth: 0,
					minHeight: 0,
					overflow: 'hidden',
					color: 'var(--krona-text)',
				}}
			>
				<Top title={DAILY_CHALLENGES_NAME} />
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						minHeight: 0,
						overflow: 'hidden',
					}}
				>
					<ChallengesApp />
				</Box>
			</Box>
		</Box>
	);
}

export default function ChallengesPage() {
	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<ChallengesPageContent />
		</CssVarsProvider>
	);
}
