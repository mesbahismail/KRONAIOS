'use client';

import * as React from 'react';
import { Suspense } from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Background from '@/components/Background';
import Top from '@/components/Top';
import NotesApp from '@/components/notes/NotesApp';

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

function NotesPageContent() {
	return (
		<Box
			sx={{
				position: 'relative',
				minHeight: '100dvh',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Background />
			<Box className="krona-main-content" sx={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
				<Top title="Notes" />
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						pt: 'calc(var(--krona-top-height, 60px) + 16px)',
						px: { xs: 2, md: 3 },
						pb: 3,
						display: 'flex',
						flexDirection: 'column',
					}}
				>
					<NotesApp />
				</Box>
			</Box>
		</Box>
	);
}

export default function NotesPage() {
	return (
		<CssVarsProvider theme={theme} defaultMode="dark">
			<CssBaseline />
			<Suspense fallback={null}>
				<NotesPageContent />
			</Suspense>
		</CssVarsProvider>
	);
}
