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
				display: 'flex',
				height: '100dvh',
				maxHeight: '100dvh',
				position: 'relative',
				overflow: 'hidden',
			}}
		>
			<Background />
			<Box
				className="krona-main-content krona-notes-page"
				sx={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					position: 'relative',
					zIndex: 1,
					minWidth: 0,
					minHeight: 0,
					overflow: 'hidden',
				}}
			>
				<Top title="Notes" />
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: { xs: 'column', md: 'row' },
						minHeight: 0,
						minWidth: 0,
						overflow: 'hidden',
						pb: { xs: 2, md: 0 },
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
