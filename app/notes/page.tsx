'use client';

import * as React from 'react';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Background from '@/components/Background';
import Top from '@/components/Top';
import NotesApp from '@/components/notes/NotesApp';
import { KRONA_JOY_PRIMARY } from '@/lib/kronaAccent';

const MOBILE_NAV_MQ = '(max-width: 899px)';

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

function NotesPageContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const noteId = searchParams.get('id');
	const [isMobileNav, setIsMobileNav] = useState(false);

	useEffect(() => {
		const mq = window.matchMedia(MOBILE_NAV_MQ);
		const sync = () => setIsMobileNav(mq.matches);
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	}, []);

	const handleTopBack = () => {
		if (isMobileNav && noteId) {
			router.replace('/notes', { scroll: false });
			return;
		}
		router.push('/');
	};

	return (
		<Box
			sx={{
				display: 'flex',
				height: '100dvh',
				maxHeight: '100dvh',
				position: 'relative',
				overflow: 'hidden',
				boxSizing: 'border-box',
				pb: {
					xs: 'calc(var(--krona-mobile-tab-height, 72px) + env(safe-area-inset-bottom, 0px))',
					md: 0,
				},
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
				<Top
					title="Notes"
					onBack={handleTopBack}
					backAriaLabel={
						isMobileNav && noteId ? 'Back to notes list' : 'Back to dashboard'
					}
				/>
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
