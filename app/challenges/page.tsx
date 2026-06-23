'use client';

import dynamic from 'next/dynamic';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { DAILY_CHALLENGES_NAME } from '@/lib/challenges';
import ChallengesPageSkeleton from '@/components/challenges/ChallengesPageSkeleton';

const ChallengesApp = dynamic(() => import('@/components/challenges/ChallengesApp'), {
	loading: () => <ChallengesPageSkeleton />,
});

const theme = extendTheme({
	colorSchemes: {
		light: { palette: { primary: { 500: '#534FFF', 600: '#534FFF' } } },
		dark: { palette: { primary: { 500: '#534FFF', 600: '#534FFF' } } },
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
				<Top title={DAILY_CHALLENGES_NAME} />
				<Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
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
