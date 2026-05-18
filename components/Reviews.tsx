'use client';

import { useEffect, useRef } from 'react';
import Box from '@mui/joy/Box';
import Card from '@mui/joy/Card';
import CardContent from '@mui/joy/CardContent';
import Typography from '@mui/joy/Typography';
import Stack from '@mui/joy/Stack';

// Section Headline and SubHeadline
const reviews = [
	{
		stars: 5,
		author: `Jina Jones`,
		content: `I was so impressed with the Geneva app. It's so easy to use and has everything I need.`,
	},
	{
		stars: 5,
		author: `Marco Reid`,
		content: `This platform is so user-friendly! Managing my finances is easy, and I feel in control.`,
	},
	{
		stars: 5,
		author: `Omar Patel`,
		content: `"A game changer for my business! The app's insights help me save money."`,
	},
	{
		stars: 5,
		author: `Derek Simmons`,
		content: `This platform simplifies complex financial data into clear visuals, perfect for everyone!`,
	},
	{
		stars: 5,
		author: `Tariq Bennett`,
		content: `Everything works smoothly. It’s clear a lot of thought went into the design.`,
	},
	{
		stars: 5,
		author: `Julien Roy`,
		content: `This app changed my budgeting! I can track expenses easily and make smart financial choices.`,
	},
];

export default function Reviews() {
	const scrollRef = useRef<HTMLDivElement>(null);
	const animationRef = useRef<number | null>(null);
	const isHovered = useRef(false);

	// Duplicate reviews for seamless infinite scroll
	const allReviews = [...reviews, ...reviews];

	useEffect(() => {
		const scrollContainer = scrollRef.current;
		if (!scrollContainer) return;

		const scrollAmount = 0.2; // Lower for slower scroll
		const frame = () => {
			if (!isHovered.current) {
				scrollContainer.scrollLeft += scrollAmount;
				// Reset scroll to start for infinite effect
				if (scrollContainer.scrollLeft >= scrollContainer.scrollWidth / 2) {
					scrollContainer.scrollLeft = 0;
				}
			}
			animationRef.current = requestAnimationFrame(frame);
		};
		animationRef.current = requestAnimationFrame(frame);

		return () => {
			if (animationRef.current) cancelAnimationFrame(animationRef.current);
		};
	}, []);

	return (
		<Box
			sx={{
				width: '100%',
				maxWidth: 1400,
				mx: 'auto',
				py: { xs: 6, md: 10 },
				overflow: 'hidden',
			}}
		>
			<Box
				ref={scrollRef}
				sx={{
					display: 'flex',
					gap: { xs: 3, md: 4 },
					overflowX: 'auto',
					scrollBehavior: 'smooth',
					cursor: 'grab',
					'&::-webkit-scrollbar': { display: 'none' },
					px: { xs: 2, md: 3, lg: 4 },
					pl: { xs: 2, md: '80px' }, // <-- 80px left padding on desktop
				}}
				onMouseEnter={() => {
					isHovered.current = true;
				}}
				onMouseLeave={() => {
					isHovered.current = false;
				}}
			>
				{allReviews.map((review, index) => (
					<Card
						key={index}
						sx={{
							borderRadius: { xs: '24px', md: '32px' },
							minWidth: { xs: 300, md: 400 },
							maxWidth: { xs: 340, md: 420 },
							flex: '0 0 auto',
							boxShadow: 'none',
							bgcolor: 'background.level1',
							position: 'relative',
						}}
					>
						<CardContent
							sx={{
								borderRadius: { xs: '12px', md: '24px' },
								p: { xs: 3, md: 3.5 },
								pb: '36px !important',
							}}
						>
							<Stack spacing={5}>
								<Stack direction="row" spacing={0.5}>
									{Array.from({ length: review.stars }).map((_, i) => (
										<Box
											key={i}
											component="span"
											sx={{
												color: 'primary.500',
												fontSize: 28,
												lineHeight: 1,
											}}
											aria-label="star"
										>
											★
										</Box>
									))}
								</Stack>
								<Stack spacing={1.5}>
									<Typography level="body-lg" fontStyle="italic">
										{`"${review.content}"`}
									</Typography>
									<Typography fontWeight="bold" level="body-md">
										{review.author}
									</Typography>
								</Stack>
							</Stack>
						</CardContent>
					</Card>
				))}
			</Box>
		</Box>
	);
}
