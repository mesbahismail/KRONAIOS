'use client';

import React from 'react';
import Box from '@mui/joy/Box';

type AiUsagePieProps = {
	/** Share of the monthly allowance still available (0–100). */
	percentRemaining: number;
	empty?: boolean;
	size?: number;
	strokeWidth?: number;
};

/**
 * Donut version of the AI allowance meter. Mirrors the accent gradient used by
 * `--krona-accent-gradient` (45deg), which SVG strokes cannot reference.
 */
export default function AiUsagePie({
	percentRemaining,
	empty = false,
	size = 18,
	strokeWidth = 3,
}: AiUsagePieProps) {
	const gradientId = React.useId().replace(/:/g, '');
	const clamped = Math.max(0, Math.min(100, percentRemaining));
	const value = empty ? 0 : clamped;
	const radius = (size - strokeWidth) / 2;
	const circumference = 2 * Math.PI * radius;
	const dash = (value / 100) * circumference;

	return (
		<Box
			component="svg"
			width={size}
			height={size}
			viewBox={`0 0 ${size} ${size}`}
			aria-hidden
			sx={{ flexShrink: 0, display: 'block' }}
		>
			<defs>
				<linearGradient
					id={gradientId}
					x1="0"
					y1={size}
					x2={size}
					y2="0"
					gradientUnits="userSpaceOnUse"
				>
					<stop offset="0%" stopColor="var(--krona-accent-stop-0, #6320de)" />
					<stop offset="34%" stopColor="var(--krona-accent-stop-34, #534fff)" />
					<stop offset="68%" stopColor="var(--krona-accent-stop-68, #15a1f1)" />
					<stop offset="100%" stopColor="var(--krona-accent-stop-100, #00bdd3)" />
				</linearGradient>
			</defs>
			<circle
				cx={size / 2}
				cy={size / 2}
				r={radius}
				fill="none"
				stroke="var(--krona-secondary-bg)"
				strokeWidth={strokeWidth}
			/>
			{value > 0 ? (
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke={empty ? 'rgba(248, 113, 113, 0.85)' : `url(#${gradientId})`}
					strokeWidth={strokeWidth}
					strokeLinecap="round"
					strokeDasharray={`${dash} ${circumference - dash}`}
					transform={`rotate(-90 ${size / 2} ${size / 2})`}
					style={{ transition: 'stroke-dasharray 0.35s ease' }}
				/>
			) : null}
		</Box>
	);
}
