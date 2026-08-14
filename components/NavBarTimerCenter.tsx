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
 * Centers the timer cluster in the flex span between the left menu and the
 * date / trailing actions.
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
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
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
