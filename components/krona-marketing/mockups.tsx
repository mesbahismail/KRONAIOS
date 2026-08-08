'use client';

import * as React from 'react';

/** Bump when replacing files in /public/app-screens so browsers skip stale caches. */
const SCREEN_ASSET_VERSION = '20260808a';

const APP_SCREENS = {
	hero: '/app-screens/Hero.png',
	heroMobile: '/app-screens/hero-mobile.png',
	dashboard: '/app-screens/Dashboard.png',
	projects: '/app-screens/Projects.png',
	routine: '/app-screens/Routine.png',
	kronaAi: '/app-screens/Krona-ai.png',
	performance: '/app-screens/Performance.png',
	reminders: '/app-screens/Reminders.png',
	challenges: '/app-screens/Daily-challenges.png',
} as const;

function screenSrc(path: string): string {
	return `${path}?v=${SCREEN_ASSET_VERSION}`;
}

function AppScreenMockup({
	src,
	alt,
	eager = false,
	frameClassName = '',
	imageClassName = 'h-auto w-full object-contain object-center',
}: {
	src: string;
	alt: string;
	eager?: boolean;
	frameClassName?: string;
	imageClassName?: string;
}) {
	return (
		<div
			className={`krona-web-mockup relative w-full min-w-0 ${frameClassName}`.trim()}
		>
			{/* Native img avoids stale Next.js optimizer cache when public screenshots are replaced. */}
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img
				src={screenSrc(src)}
				alt={alt}
				loading={eager ? 'eager' : 'lazy'}
				decoding="async"
				fetchPriority={eager ? 'high' : 'auto'}
				className={imageClassName}
			/>
		</div>
	);
}

export function HeroDashboardMockup({
	variant = 'desktop',
}: {
	variant?: 'desktop' | 'mobile';
}) {
	const isMobile = variant === 'mobile';
	const src = isMobile ? APP_SCREENS.heroMobile : APP_SCREENS.hero;

	return (
		<AppScreenMockup
			src={src}
			alt="Krona home dashboard — tasks, timer, AI, and daily progress in one view"
			eager
			frameClassName={
				isMobile
					? 'krona-web-mockup--hero krona-web-mockup--hero-mobile'
					: 'krona-web-mockup--hero'
			}
			imageClassName={
				isMobile
					? 'block h-auto w-full object-contain object-center'
					: 'block h-full w-full object-cover object-center'
			}
		/>
	);
}

const FEATURE_SCREEN_BY_VARIANT: Record<number, { src: string; alt: string }> = {
	0: {
		src: APP_SCREENS.dashboard,
		alt: 'Krona focus timer with tasks and daily progress',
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
		src: APP_SCREENS.kronaAi,
		alt: 'Krona AI assistant helping generate content and automate tasks',
	},
	4: {
		src: APP_SCREENS.challenges,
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
		/>
	);
}
