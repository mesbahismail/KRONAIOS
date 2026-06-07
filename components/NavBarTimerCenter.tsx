'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';

type NavBarTimerCenterProps = {
	children: React.ReactNode;
	sx?: SxProps;
	'data-tour'?: string;
};

/** Pins timer controls to the true horizontal center of the top bar. */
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
				maxWidth: {
					xs: 'min(72vw, 360px)',
					sm: 'min(56vw, 480px)',
					md: 'min(48vw, 560px)',
				},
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
