'use client';

import * as React from 'react';
import Image from 'next/image';

const APP_SCREENS = {
	dashboard: '/app-screens/Dashboard.png',
	projects: '/app-screens/Projects.png',
	routine: '/app-screens/Routine.png',
	notes: '/app-screens/Notes.png',
	performance: '/app-screens/Performance.png',
	reminders: '/app-screens/Reminders.png',
} as const;

const SCREEN_SIZE = { width: 3024, height: 1508 } as const;

function AppScreenMockup({
	src,
	alt,
	eager = false,
	frameClassName = '',
	imageClassName = 'h-auto w-full object-cover object-top',
	sizes = '(max-width: 1024px) 100vw, 50vw',
}: {
	src: string;
	alt: string;
	eager?: boolean;
	frameClassName?: string;
	imageClassName?: string;
	sizes?: string;
}) {
	return (
		<div
			className={`krona-web-mockup relative w-full min-w-0 overflow-hidden ${frameClassName}`.trim()}
			style={{ background: 'var(--km-mockup-bg)' }}
		>
			<Image
				src={src}
				alt={alt}
				width={SCREEN_SIZE.width}
				height={SCREEN_SIZE.height}
				loading={eager ? 'eager' : 'lazy'}
				fetchPriority={eager ? 'high' : undefined}
				className={imageClassName}
				sizes={sizes}
			/>
		</div>
	);
}

export function HeroDashboardMockup() {
	return (
		<AppScreenMockup
			src={APP_SCREENS.dashboard}
			alt="Krona dashboard — tasks, timer, notes, and daily progress in one view"
			eager
			frameClassName="krona-web-mockup--hero"
			sizes="(max-width: 1024px) min(100vw, 1000px), 60vw"
		/>
	);
}

const FEATURE_SCREEN_BY_VARIANT: Record<number, { src: string; alt: string }> = {
	0: {
		src: APP_SCREENS.dashboard,
		alt: 'Krona dashboard with focus timer and daily progress',
	},
	1: {
		src: APP_SCREENS.projects,
		alt: 'Krona projects and tasks view',
	},
	2: {
		src: APP_SCREENS.routine,
		alt: 'Krona daily routine schedule',
	},
	3: {
		src: APP_SCREENS.notes,
		alt: 'Krona notes workspace',
	},
	4: {
		src: APP_SCREENS.dashboard,
		alt: 'Krona daily challenges with custom rewards and progress tracking',
	},
	5: {
		src: APP_SCREENS.performance,
		alt: 'Krona performance and analytics',
	},
};

type FeatureVisualProps = { variant: number };

export function FeatureVisual({ variant }: FeatureVisualProps) {
	const screen = FEATURE_SCREEN_BY_VARIANT[variant] ?? FEATURE_SCREEN_BY_VARIANT[0];

	return (
		<AppScreenMockup
			src={screen.src}
			alt={screen.alt}
			frameClassName="krona-web-mockup--feature"
			imageClassName="krona-web-mockup--feature-img h-auto w-full"
			sizes="(max-width: 1024px) 100vw, (max-width: 1400px) 45vw, 560px"
		/>
	);
}
