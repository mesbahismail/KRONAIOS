import React from 'react';
import { CssBaseline, CssVarsProvider, Box, Typography } from '@mui/joy';
import PomodoroMiniWidget from './PomodoroMiniWidget';

function App() {
	return (
		<CssVarsProvider>
			<CssBaseline />
			<Box sx={{ p: 4 }}>
				<Typography level="h2" sx={{ mb: 2 }}>
					Reminders
				</Typography>
				<PomodoroMiniWidget />
			</Box>
		</CssVarsProvider>
	);
}

export default App;
