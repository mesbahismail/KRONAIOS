'use client';

import * as React from 'react';
import Image from 'next/image';

const APP_SCREENS = {
	hero: '/app-screens/Hero.webp',
	heroMobile: '/app-screens/hero-mobile.webp',
	dashboard: '/app-screens/Dashboard.webp',
	projects: '/app-screens/Projects.webp',
	routine: '/app-screens/Routine.webp',
	kronaAi: '/app-screens/Krona-ai.webp',
	performance: '/app-screens/Performance.webp',
	reminders: '/app-screens/Reminders.webp',
	challenges: '/app-screens/Daily-challenges.webp',
} as const;

function screenSrc(path: string): string {
	return path;
}

function AppScreenMockup({
	src,
	alt,
	eager = false,
	frameClassName = '',
	imageClassName = 'h-auto w-full object-contain object-center',
	width = 1400,
	height = 1400,
	sizes = '(max-width: 1023px) 100vw, 50vw',
}: {
	src: string;
	alt: string;
	eager?: boolean;
	frameClassName?: string;
	imageClassName?: string;
	width?: number;
	height?: number;
	sizes?: string;
}) {
	return (
		<div
			className={`krona-web-mockup relative w-full min-w-0 ${frameClassName}`.trim()}
		>
			<Image
				src={screenSrc(src)}
				alt={alt}
				width={width}
				height={height}
				sizes={sizes}
				quality={88}
				priority={eager}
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
			imageClassName="block h-auto w-full object-contain object-center"
			width={isMobile ? 1032 : 1400}
			height={isMobile ? 788 : 1400}
			sizes={isMobile ? '100vw' : '(max-width: 1279px) 50vw, 700px'}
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
