'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';

type NavBarTimerCenterProps = {
	children: React.ReactNode;
	sx?: SxProps;
	'data-tour'?: string;
};

/**
 * Pins the timer cluster to the horizontal center of the web top bar —
 * visually between the left menu/greeting and the date/actions on the right.
 */
export default function NavBarTimerCenter({
	children,
	sx,
	'data-tour': dataTour,
}: NavBarTimerCenterProps) {
	return (
		<Box
			data-tour={dataTour}
			sx={{
				position: 'absolute',
				left: '50%',
				top: '50%',
				transform: 'translate(-50%, -50%)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				width: 'max-content',
				maxWidth: 'min(560px, calc(var(--krona-top-width, 100vw) * 0.48))',
				minWidth: 0,
				pointerEvents: 'auto',
				zIndex: 2,
				...sx,
			}}
		>
			{children}
		</Box>
	);
}
