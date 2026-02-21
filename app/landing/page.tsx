'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Link from '@mui/joy/Link';
import Sheet from '@mui/joy/Sheet';
import { PlayCircle, ArrowRight } from 'lucide-react';
import { ChevronDown } from 'lucide-react';
import Background from '@/components/Background';
import Logo from '@/components/Logo';
import Reviews from '@/components/Reviews';
import Accordion from '@mui/joy/Accordion';
import AccordionSummary from '@mui/joy/AccordionSummary';
import AccordionDetails from '@mui/joy/AccordionDetails';
import TopLanding from '@/components/TopLanding';
import Footer from '@/components/Footer';

const theme = extendTheme({
	colorSchemes: {
		light: {
			palette: {
				primary: {
					500: '#6366f1',
				},
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

export default function LandingPage() {
	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />

			{/* Background absolutely positioned and always visible */}
			<Box
				sx={{
					position: 'fixed',
					inset: 0,
					width: '100vw',
					height: '100vh',
					color: '#1a1d26ff',
					backgroundColor: '#1a1d26ff',
					zIndex: 0,
					pointerEvents: 'none',
				}}
			></Box>

			{/* Main content above background */}
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					flexDirection: 'column',
					bgcolor: 'transparent',
					position: 'relative',
					overflow: 'hidden',
					zIndex: 1,
				}}
			>
				{/* Top Bar */}
				<TopLanding />

				{/* Hero Section */}
				<Box
					sx={{
						width: '100%',
						px: { xs: 2, md: '120px' },
						pt: 14,
						pb: 8,
						boxSizing: 'border-box',
					}}
				>
					<Box
						sx={{
							background: 'var(--krona-accent-gradient)',
							borderRadius: '32px',
							height: '100%',
							p: { xs: 3, md: '80px' },
							boxSizing: 'border-box',
							display: 'flex',
							flexDirection: { xs: 'column', md: 'row' },
							alignItems: 'stretch',
							justifyContent: 'center',
							gap: { xs: 4, md: '64px' },
							width: '100%',
							maxWidth: '100%',
						}}
					>
						{/* Left: Text */}
						<Box
							sx={{
								flex: { xs: 'unset', md: '0 0 40%' },
								width: { xs: '100%', md: '40%' },
								minWidth: 0,
								display: 'flex',
								flexDirection: 'column',
								alignItems: { xs: 'center', md: 'flex-start' },
								textAlign: { xs: 'center', md: 'left' },
								gap: '20px',
								justifyContent: 'center',
								boxSizing: 'border-box',
							}}
						>
							<Typography
								level="h1"
								sx={{
									fontWeight: 800,
									fontSize: { xs: '2.2rem', md: '2.8rem' },
									color: '#fff',
									mb: 1,
									letterSpacing: 0.5,
									width: '100%',
									maxWidth: '100%',
								}}
							>
								You&apos;re in <br />
								THE ZONE now!
							</Typography>
							<Typography
								level="h3"
								sx={{
									fontWeight: 500,
									fontSize: { xs: '1.1rem', md: '1.3rem' },
									color: 'rgba(255,255,255,0.85)',
									mb: 1,
									maxWidth: '100%',
									width: '100%',
								}}
							>
								You juggle deadlines, clients, invoices, and creative blocks.
								Krona brings it all together!
							</Typography>
							<Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
								<Button
									variant="solid"
									color="primary"
									endDecorator={<ArrowRight size={20} />}
									sx={{
										borderRadius: '100px',
										height: 48,
										fontWeight: 600,
										fontSize: 16,
										fontFamily: 'Poppins, sans-serif',
										px: 3,
										boxShadow: '0 2px 8px 0 rgba(99,102,241,0.08)',
										background: '#fff',
										color: '#1a1d26ff',
										textTransform: 'none',
										'&:hover': {
											background: '#f5f5ff',
										},
									}}
									component="a"
									href="/sign"
								>
									Get Started for Free
								</Button>
								<Button
									variant="plain"
									color="neutral"
									startDecorator={<PlayCircle size={20} />}
									sx={{
										borderRadius: '100px',
										height: 48,
										fontWeight: 600,
										fontSize: 16,
										fontFamily: 'Poppins, sans-serif',
										px: 2.5,
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										color: '#fff',
										border: '1.5px solid #fff',
										textTransform: 'none',
										'&:hover': {
											background: 'rgba(255,255,255,0.08)',
										},
									}}
									component="a"
									href="#video"
								>
									Watch Video
								</Button>
							</Box>
							{/* Comment Item */}
							<Box
								sx={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: { xs: 'center', md: 'flex-start' },
									gap: 1,
									mt: 3,
									width: '100%',
									maxWidth: 320,
								}}
							>
								{/* Top: Avatar and Stars */}
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
									{/* Avatar */}
									<Box
										sx={{
											width: 48,
											height: 48,
											borderRadius: '50%',
											overflow: 'hidden',
											boxShadow: '0 2px 8px 0 rgba(99,102,241,0.10)',
											mr: 1,
										}}
									>
										<img
											src="/avatar-demo.jpg"
											alt="User Avatar"
											style={{
												width: '100%',
												height: '100%',
												objectFit: 'cover',
											}}
										/>
									</Box>
									<Box sx={{ display: 'flex', flexDirection: 'column' }}>
										<Typography
											level="body-md"
											sx={{
												color: '#fff',
												fontWeight: 700,
												fontSize: 16,
											}}
										>
											Hilda Johnson
										</Typography>
										{/* Stars */}
										<Box
											sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
										>
											{Array.from({ length: 5 }).map((_, i) => (
												<span
													key={i}
													style={{ color: '#FFD700', fontSize: 20 }}
												>
													★
												</span>
											))}
										</Box>
									</Box>
								</Box>
								{/* Review */}
								<Typography
									level="body-md"
									sx={{
										color: '#fff',
										opacity: 0.92,
										fontWeight: 500,
										mt: 0.5,
										textAlign: { xs: 'center', md: 'left' },
										width: '100%',
									}}
								>
									&quot;Krona keeps me focused and organized every day!&quot;
								</Typography>
							</Box>
						</Box>
						{/* Right: Mockup */}
						<Box
							sx={{
								flex: { xs: 'unset', md: '0 0 60%' },
								width: { xs: '100%', md: '60%' },
								minWidth: 0,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								boxSizing: 'border-box',
							}}
						>
							<Box
								sx={{
									width: '100%',
									aspectRatio: '784 / 508',
									maxWidth: 784,
									maxHeight: 508,
									minWidth: 240,
									minHeight: 120,
									border: '6px solid #fff',
									borderRadius: '24px',
									boxShadow: '0 8px 32px 0 rgba(99,102,241,0.10)',
									overflow: 'hidden',
									transform: 'rotate(-11.93deg)',
									background: '#f7f7fb',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									transition: 'width 0.3s, height 0.3s',
									boxSizing: 'border-box',
								}}
							>
								<img
									src="/mockup.png"
									alt="Krona Web App Mockup"
									style={{
										width: '100%',
										height: '100%',
										objectFit: 'cover',
										borderRadius: 18,
										boxShadow: '0 2px 12px 0 rgba(99,102,241,0.08)',
									}}
								/>
							</Box>
						</Box>
					</Box>
				</Box>

				{/* Subheadline and Headline Section */}
				<Box
					sx={{
						width: '100%',
						px: { xs: 2, md: '120px' },
						mt: 8,
						mb: 6,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: 2,
					}}
				>
					<Typography
						level="body-lg"
						sx={{
							color: '#fff',
							opacity: 0.85,
							fontWeight: 500,
							fontSize: { xs: 18, md: 22 },
							textAlign: 'center',
							mb: 1,
							maxWidth: 700,
						}}
					>
						The all-in-one toolkit for creative professionals and teams.
					</Typography>
					<Typography
						level="h2"
						sx={{
							color: '#fff',
							fontWeight: 800,
							fontSize: { xs: 32, md: 44 },
							textAlign: 'center',
							letterSpacing: 0.5,
							maxWidth: 800,
						}}
					>
						Everything you need to focus, deliver, and grow.
					</Typography>
				</Box>

				{/* Features Sections (Alternating) */}
				{[
					{
						headline: 'Pomodoro Focus',
						text: 'Stay productive with built-in Pomodoro timers and session tracking.',
						img: '/mockup.png',
					},
					{
						headline: 'Analytics Dashboard',
						text: 'Visualize your work and rest patterns, track progress, and optimize your workflow.',
						img: '/mockup.png',
					},
					{
						headline: 'Task Management',
						text: 'Organize your projects, tasks, and notes in one place for seamless productivity.',
						img: '/mockup.png',
					},
					{
						headline: 'Client Invoicing',
						text: 'Generate and manage invoices for your clients with ease.',
						img: '/mockup.png',
					},
					{
						headline: 'Calendar Integration',
						text: 'Sync your tasks and deadlines with your favorite calendar apps.',
						img: '/mockup.png',
					},
					{
						headline: 'Team Collaboration',
						text: 'Work together with your team, assign tasks, and share notes.',
						img: '/mockup.png',
					},
					{
						headline: 'Reminders & Notifications',
						text: 'Never miss a deadline with smart reminders and notifications.',
						img: '/mockup.png',
					},
					{
						headline: 'Customizable Workspaces',
						text: 'Personalize your workspace to fit your workflow and style.',
						img: '/mockup.png',
					},
				].map((feature, idx) => (
					<Box
						key={feature.headline}
						sx={{
							width: '100%',
							px: { xs: 2, md: '120px' },
							py: { xs: 4, md: 8 },
							boxSizing: 'border-box',
						}}
					>
						<Box
							sx={{
								display: 'flex',
								flexDirection: {
									xs: 'column',
									md: 'row',
								},
								alignItems: 'center',
								gap: { xs: 4, md: '64px' },
								width: '100%',
								boxSizing: 'border-box',
							}}
						>
							{/* Text Side */}
							<Box
								sx={{
									flex: { xs: 'unset', md: '0 0 calc(40% - 32px)' },
									width: { xs: '100%', md: 'calc(40% - 32px)' },
									minWidth: 0,
									display: 'flex',
									flexDirection: 'column',
									alignItems: { xs: 'center', md: 'flex-start' },
									textAlign: 'left',
									gap: 2,
									justifyContent: 'center',
									boxSizing: 'border-box',
									order: { xs: 1, md: idx % 2 === 0 ? 1 : 2 },
								}}
							>
								<Typography
									level="h2"
									sx={{
										color: '#fff',
										fontWeight: 700,
										fontSize: { xs: 26, md: 32 },
										mb: 1,
										textAlign: 'left',
										width: '100%',
									}}
								>
									{feature.headline}
								</Typography>
								<Typography
									level="body-lg"
									sx={{
										color: 'rgba(255,255,255,0.85)',
										fontWeight: 400,
										fontSize: { xs: 16, md: 20 },
										textAlign: 'left',
										width: '100%',
									}}
								>
									{feature.text}
								</Typography>
							</Box>
							{/* Mockup Side */}
							<Box
								sx={{
									flex: { xs: 'unset', md: '0 0 calc(60% - 32px)' },
									width: { xs: '100%', md: 'calc(60% - 32px)' },
									minWidth: 0,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									boxSizing: 'border-box',
									order: { xs: 2, md: idx % 2 === 0 ? 2 : 1 },
								}}
							>
								<Box
									sx={{
										width: '100%',
										aspectRatio: '784 / 508',
										maxWidth: 784,
										maxHeight: 508,
										minWidth: 240,
										minHeight: 120,
										border: '6px solid #fff',
										borderRadius: '24px',
										boxShadow: '0 8px 32px 0 rgba(99,102,241,0.10)',
										overflow: 'hidden',
										transform: 'rotate(0deg)',
										background: '#f7f7fb',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										transition: 'width 0.3s, height 0.3s',
										boxSizing: 'border-box',
									}}
								>
									<img
										src={feature.img}
										alt={feature.headline}
										style={{
											width: '100%',
											height: '100%',
											objectFit: 'cover',
											borderRadius: 18,
											boxShadow: '0 2px 12px 0 rgba(99,102,241,0.08)',
										}}
									/>
								</Box>
							</Box>
						</Box>
					</Box>
				))}

				<Box
					sx={{
						width: '100%',
						px: { xs: 2, md: '120px' },
						mt: 8,
						mb: 6,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: 2,
					}}
				>
					<Typography
						level="body-lg"
						sx={{
							color: '#fff',
							opacity: 0.85,
							fontWeight: 500,
							fontSize: { xs: 18, md: 22 },
							textAlign: 'center',
							mb: 1,
							maxWidth: 700,
						}}
					>
						The all-in-one toolkit for creative professionals and teams.
					</Typography>
					<Typography
						level="h2"
						sx={{
							color: '#fff',
							fontWeight: 800,
							fontSize: { xs: 32, md: 44 },
							textAlign: 'center',
							letterSpacing: 0.5,
							maxWidth: 800,
						}}
					>
						Everything you need to focus, deliver, and grow.
					</Typography>
				</Box>
				<Reviews />

				{/* Questions & Answers Section */}
				<Box
					id="questions"
					sx={{
						width: '100%',
						px: { xs: 2, md: '120px' },
						mt: 8,
						mb: 6,
						maxWidth: 900,
						mx: 'auto',
					}}
				>
					<Typography
						level="h2"
						sx={{
							color: '#fff',
							fontWeight: 800,
							fontSize: { xs: 28, md: 38 },
							textAlign: 'center',
							letterSpacing: 0.5,
							mb: 4,
						}}
					>
						Frequently Asked Questions
					</Typography>
					<Accordion
						sx={{
							background: 'transparent',
							color: '#fff',
							borderRadius: '16px',
							boxShadow: 'none',
							'& .MuiAccordionSummary-root': { px: 0 },
							'& .MuiAccordionDetails-root': { px: 0 },
						}}
						defaultExpanded={true}
					>
						<AccordionItem
							question="What is Krona?"
							answer="Krona is an all-in-one productivity and focus platform for creative professionals and teams. It helps you manage tasks, track time, invoice clients, and more."
						/>
						<AccordionItem
							question="Is Krona free to use?"
							answer="Krona offers a free trial. After the trial, you can choose a plan that fits your needs."
						/>
						<AccordionItem
							question="Can I use Krona with my team?"
							answer="Yes, Krona is designed for both individuals and teams. You can collaborate, share files, and manage team projects seamlessly."
						/>
						<AccordionItem
							question="What happens after the free trial?"
							answer="After the 30-day free trial, you can choose to subscribe to one of our paid plans or continue using the free version with limited features."
						/>
						<AccordionItem
							question="How do I cancel my subscription?"
							answer="You can cancel your subscription at any time from your account settings. No cancellation fees apply."
						/>
					</Accordion>

					{/* Bottom CTA */}
					<Box
						sx={{
							mt: 4,
							textAlign: 'center',
							width: '100%',
							px: { xs: 2, md: '120px' },
						}}
					>
						<Button
							variant="solid"
							color="primary"
							sx={{
								borderRadius: '100px',
								height: 48,
								fontWeight: 600,
								fontSize: 16,
								fontFamily: 'Poppins, sans-serif',
								px: 3,
								boxShadow: '0 2px 8px 0 rgba(99,102,241,0.08)',
								background: '#fff',
								color: '#6061F3',
								textTransform: 'none',
								'&:hover': {
									background: '#f5f5ff',
								},
							}}
							component="a"
							href="/sign"
						>
							Get Started for Free
						</Button>
					</Box>
				</Box>

				{/* Final CTA Section */}
				<Box
					sx={{
						width: '100%',
						px: { xs: 2, md: '120px' },
						pt: 14,
						pb: 8,
						boxSizing: 'border-box',
					}}
				>
					<Box
						sx={{
							background: 'var(--krona-accent-gradient)',
							borderRadius: '32px',
							height: '100%',
							p: { xs: 3, md: '80px' },
							boxSizing: 'border-box',
							display: 'flex',
							flexDirection: { xs: 'column', md: 'row' },
							alignItems: 'stretch',
							justifyContent: 'center',
							gap: { xs: 4, md: '64px' },
							width: '100%',
							maxWidth: '100%',
						}}
					>
						{/* Left: Text */}
						<Box
							sx={{
								flex: { xs: 'unset', md: '0 0 40%' },
								width: { xs: '100%', md: '40%' },
								minWidth: 0,
								display: 'flex',
								flexDirection: 'column',
								alignItems: { xs: 'center', md: 'flex-start' },
								textAlign: { xs: 'center', md: 'left' },
								gap: '20px',
								justifyContent: 'center',
								boxSizing: 'border-box',
							}}
						>
							<Typography
								level="h1"
								sx={{
									fontWeight: 800,
									fontSize: { xs: '2.2rem', md: '2.8rem' },
									color: '#fff',
									mb: 1,
									letterSpacing: 0.5,
									width: '100%',
									maxWidth: '100%',
								}}
							>
								You&apos;re in <br />
								THE ZONE now!
							</Typography>
							<Typography
								level="h3"
								sx={{
									fontWeight: 500,
									fontSize: { xs: '1.1rem', md: '1.3rem' },
									color: 'rgba(255,255,255,0.85)',
									mb: 1,
									maxWidth: '100%',
									width: '100%',
								}}
							>
								You juggle deadlines, clients, invoices, and creative blocks.
								Krona brings it all together!
							</Typography>
							<Button
								variant="solid"
								color="primary"
								sx={{
									borderRadius: '100px',
									height: 48,
									fontWeight: 600,
									fontSize: 16,
									fontFamily: 'Poppins, sans-serif',
									px: 3,
									boxShadow: '0 2px 8px 0 rgba(99,102,241,0.08)',
									background: '#fff',
									color: '#6061F3',
									textTransform: 'none',
									'&:hover': {
										background: '#f5f5ff',
									},
								}}
								component="a"
								href="/sign"
							>
								Get Started for Free
							</Button>
						</Box>
						{/* Right: Mockup */}
						<Box
							sx={{
								flex: { xs: 'unset', md: '0 0 60%' },
								width: { xs: '100%', md: '60%' },
								minWidth: 0,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								boxSizing: 'border-box',
							}}
						>
							<Box
								sx={{
									width: '100%',
									aspectRatio: '784 / 508',
									maxWidth: 784,
									maxHeight: 508,
									minWidth: 240,
									minHeight: 120,
									border: '6px solid #fff',
									borderRadius: '24px',
									boxShadow: '0 8px 32px 0 rgba(99,102,241,0.10)',
									overflow: 'hidden',
									transform: 'rotate(-11.93deg)',
									background: '#f7f7fb',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									transition: 'width 0.3s, height 0.3s',
									boxSizing: 'border-box',
								}}
							>
								<img
									src="/mockup.png"
									alt="Krona Web App Mockup"
									style={{
										width: '100%',
										height: '100%',
										objectFit: 'cover',
										borderRadius: 18,
										boxShadow: '0 2px 12px 0 rgba(99,102,241,0.08)',
									}}
								/>
							</Box>
						</Box>
					</Box>
				</Box>

				<Footer />
			</Box>
		</CssVarsProvider>
	);
}

type AccordionItemProps = {
	question: string;
	answer: string;
};

function AccordionItem({ question, answer }: AccordionItemProps) {
	const [expanded, setExpanded] = React.useState(false);

	return (
		<Accordion
			expanded={expanded}
			onChange={(_, newExpanded) => setExpanded(newExpanded)}
			sx={{
				background: 'transparent',
				borderRadius: '12px',
				border: '1px solid rgba(255,255,255,0.1)',
				mb: 2,
				'&:last-child': { mb: 0 },
			}}
		>
			<AccordionSummary
				sx={{
					p: 0,
					minHeight: 48,
					'&.Mui-expanded': {
						minHeight: 48,
					},
				}}
				onClick={() => setExpanded((prev) => !prev)}
			>
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						p: 2,
						borderRadius: '12px',
						backgroundColor: expanded ? 'rgba(255,255,255,0.1)' : 'transparent',
						transition: 'background-color 0.3s',
					}}
				>
					<Typography
						level="body-lg"
						sx={{
							color: '#fff',
							fontWeight: 500,
							flex: 1,
							mr: 2,
							textAlign: 'left',
						}}
					>
						{question}
					</Typography>
					<ChevronDown
						size={24}
						style={{
							color: '#fff',
							transition: 'transform 0.3s',
							transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
						}}
					/>
				</Box>
			</AccordionSummary>
			<AccordionDetails
				sx={{
					p: 2,
					pt: 0,
					pb: 3,
					borderTop: '1px solid rgba(255,255,255,0.1)',
				}}
			>
				<Typography
					level="body-md"
					sx={{
						color: 'rgba(255,255,255,0.85)',
						fontWeight: 400,
						textAlign: 'left',
					}}
				>
					{answer}
				</Typography>
			</AccordionDetails>
		</Accordion>
	);
}
