'use client';

import * as React from 'react';
import { Box } from '@mui/joy';

export default function Background() {
	const [currentBg, setCurrentBg] = React.useState<string>('/background-1.mp4');
	const videoRef = React.useRef<HTMLVideoElement>(null);

	// Listen for background change events from Top component
	React.useEffect(() => {
		const handleBgApply = (e: Event) => {
			const customEvent = e as CustomEvent<{ src: string }>;
			setCurrentBg(customEvent.detail.src);
			// Persist to localStorage
			localStorage.setItem('krona:background', customEvent.detail.src);
		};

		window.addEventListener('krona:backgroundApply', handleBgApply);

		// Load saved background from localStorage on mount
		const saved = localStorage.getItem('krona:background');
		if (saved) {
			setCurrentBg(saved);
		}

		return () => {
			window.removeEventListener('krona:backgroundApply', handleBgApply);
		};
	}, []);

	// Force video to reload when currentBg changes
	React.useEffect(() => {
		if (videoRef.current) {
			videoRef.current.load();
			videoRef.current.play().catch(() => {
				// Ignore autoplay errors
			});
		}
	}, [currentBg]);

	return (
		<Box
			sx={{
				position: 'fixed',
				inset: 0,
				zIndex: 0,
				overflow: 'hidden',
				backgroundColor: 'black',
				pointerEvents: 'none',
			}}
		>
			<video
				ref={videoRef}
				autoPlay
				loop
				muted
				playsInline
				style={{
					width: '100%',
					height: '100%',
					objectFit: 'cover',
					filter: 'blur(50px)',
					display: 'block',
				}}
			>
				<source src={currentBg} type="video/mp4" />
				Your browser does not support the video tag.
			</video>
			{/* Overlay */}
			<Box
				sx={{
					position: 'fixed',
					inset: 0,
					bgcolor: 'rgba(28, 25, 39, 0.72)',
					pointerEvents: 'none',
				}}
			/>
		</Box>
	);
}
