'use client';

import * as React from 'react';

/** Bump when replacing files in /public/app-screens so browsers skip stale caches. */
const SCREEN_ASSET_VERSION = '20260711d';

const APP_SCREENS = {
	dashboard: '/app-screens/Dashboard.png',
	projects: '/app-screens/Projects.png',
	routine: '/app-screens/Routine.png',
	notes: '/app-screens/Notes.png',
	performance: '/app-screens/Performance.png',
	reminders: '/app-screens/Reminders.png',
	challenges: '/app-screens/Daily-challenges.png',
} as const;

const HERO_HOME_VIDEO = '/app-screens/Home.mp4';
const HERO_VIDEO_SIZE = { width: 3024, height: 1644 } as const;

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
			className={`krona-web-mockup relative w-full min-w-0 overflow-hidden ${frameClassName}`.trim()}
			style={{ background: 'var(--km-mockup-bg)' }}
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

export function HeroDashboardMockup() {
	const videoRef = React.useRef<HTMLVideoElement>(null);

	React.useEffect(() => {
		const video = videoRef.current;
		if (!video) return;
		video.muted = true;
		const play = () => {
			void video.play().catch(() => {
				/* Autoplay can be blocked until interaction; muted+playsInline usually works. */
			});
		};
		if (video.readyState >= 2) {
			play();
		} else {
			video.addEventListener('loadeddata', play, { once: true });
		}
	}, []);

	return (
		<div
			className="krona-web-mockup krona-web-mockup--hero relative w-full min-w-0 overflow-hidden"
			style={{ background: 'var(--km-mockup-bg)' }}
		>
			<video
				ref={videoRef}
				autoPlay
				muted
				loop
				playsInline
				preload="auto"
				aria-label="Krona home dashboard — tasks, timer, notes, and daily progress in one view"
				className="block h-auto w-full object-cover object-top"
				style={{
					aspectRatio: `${HERO_VIDEO_SIZE.width} / ${HERO_VIDEO_SIZE.height}`,
				}}
			>
				<source src={screenSrc(HERO_HOME_VIDEO)} type="video/mp4" />
			</video>
		</div>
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
		src: APP_SCREENS.notes,
		alt: 'Krona notes workspace',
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
