'use client';

import Image from 'next/image';
import { Box } from '@mui/joy';

type KronaAiNavIconProps = {
	size?: number;
};

/** Spark icon for the Krona AI control in the top nav. */
export default function KronaAiNavIcon({ size = 18 }: KronaAiNavIconProps) {
	return (
		<Box
			component="span"
			aria-hidden
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				lineHeight: 0,
				// Soft cyan glow so the spark reads shiny against the glass nav.
				filter:
					'drop-shadow(0 0 1px rgba(237, 253, 255, 0.48)) drop-shadow(0 0 2.5px rgba(113, 203, 255, 0.42)) drop-shadow(0 0 5px rgba(113, 203, 255, 0.22))',
			}}
		>
			<Image
				src="/krona-ai-icon.svg"
				alt=""
				width={size}
				height={size}
				priority
			/>
		</Box>
	);
}
