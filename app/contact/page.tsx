'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/joy';

export default function ContactPage() {
	return (
		<Box sx={{ py: 8, textAlign: 'center' }}>
			<Typography level="h2" sx={{ color: '#fff' }}>
				Contact
			</Typography>
			<Typography sx={{ color: 'rgba(255,255,255,0.72)', mt: 1 }}>
				Contact page is coming soon.
			</Typography>
		</Box>
	);
}
