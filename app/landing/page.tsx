'use client';

import * as React from 'react';
import {
	Box,
	Button,
	Chip,
	Container,
	Link,
	Sheet,
	Stack,
	Typography,
} from '@mui/joy';
import {
	ArrowRight,
	BarChart3,
	BellRing,
	CalendarCheck2,
	Clock3,
	ReceiptText,
	Sparkles,
	Target,
} from 'lucide-react';
import Logo from '@/components/Logo';
import Footer from '@/components/footer';

const features = [
	{
		title: 'Deep Focus',
		description: 'Pomodoro flow with clear sessions and momentum tracking.',
		icon: Clock3,
	},
	{
		title: 'Project Clarity',
		description: 'Tasks, priorities, and progress in one clean workspace.',
		icon: Target,
	},
	{
		title: 'Performance Insights',
		description: 'See your patterns and improve output with live analytics.',
		icon: BarChart3,
	},
	{
		title: 'Smart Routine',
		description: 'Plan repeatable habits and stay consistent every day.',
		icon: CalendarCheck2,
	},
	{
		title: 'Invoices + Finance',
		description: 'Create invoices and monitor money without extra tools.',
		icon: ReceiptText,
	},
	{
		title: 'Reminders',
		description: 'Get nudges at the right time so nothing slips.',
		icon: BellRing,
	},
];

export default function LandingPage() {
	const [isScrolled, setIsScrolled] = React.useState(false);

	React.useEffect(() => {
		const onScroll = () => setIsScrolled(window.scrollY > 8);
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	return (
		<Box
			sx={{
				position: 'relative',
				width: '100vw',
				ml: 'calc(50% - 50vw)',
				bgcolor: '#040D13',
				minHeight: '100vh',
				overflow: 'hidden',
			}}
		>
			<Box
				sx={{
					position: 'absolute',
					inset: 0,
					background:
						'radial-gradient(800px 420px at 20% 12%, rgba(52,179,241,0.2), transparent 62%), radial-gradient(720px 400px at 86% 6%, rgba(52,179,241,0.14), transparent 64%)',
					pointerEvents: 'none',
				}}
			/>

			<Sheet
				sx={{
					position: 'fixed',
					top: 0,
					left: 0,
					right: 0,
					zIndex: 20,
					px: { xs: 2, md: 5 },
					py: 1.5,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					bgcolor: isScrolled ? 'rgba(4, 13, 19, 0.72)' : 'transparent',
					backdropFilter: isScrolled ? 'blur(10px)' : 'none',
					WebkitBackdropFilter: isScrolled ? 'blur(10px)' : 'none',
					borderBottom: isScrolled
						? '1px solid rgba(109, 168, 198, 0.2)'
						: '1px solid transparent',
					transition: 'all 0.25s ease',
				}}
			>
				<Stack direction="row" spacing={1} alignItems="center">
					<Logo />
					<Typography level="title-lg" sx={{ color: '#fff', fontWeight: 700 }}>
						KRONA
					</Typography>
				</Stack>

				<Stack direction="row" spacing={1.25} alignItems="center">
					<Button
						component="a"
						href="/signin/password_signin"
						variant="plain"
						color="secondary"
						sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
					>
						Login
					</Button>
					<Button
						component="a"
						href="/signin/signup"
						variant="solid"
						endDecorator={<ArrowRight size={16} />}
					>
						Sign up
					</Button>
				</Stack>
			</Sheet>

			<Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, pt: 15, pb: 8 }}>
				<Stack spacing={4} alignItems="center" sx={{ textAlign: 'center' }}>
					<Chip
						variant="soft"
						startDecorator={<Sparkles size={14} />}
						sx={{
							bgcolor: 'rgba(10, 30, 40, 0.78)',
							border: '1px solid rgba(52,179,241,0.45)',
							color: '#8EDBFF',
						}}
					>
						Focus. Ship. Repeat.
					</Chip>

					<Typography
						level="h1"
						sx={{
							color: '#fff',
							fontWeight: 800,
							maxWidth: 850,
							fontSize: { xs: '2.1rem', md: '3.15rem' },
							lineHeight: 1.12,
						}}
					>
						Your creative command center for work, focus, and growth.
					</Typography>

					<Typography
						sx={{
							color: '#9AAAB6',
							maxWidth: 720,
							fontSize: { xs: '1rem', md: '1.1rem' },
						}}
					>
						Krona combines timer, projects, reminders, invoices, finances, and
						performance into one minimal workspace.
					</Typography>

					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
						<Button component="a" href="/signin/signup" variant="solid" size="lg">
							Start free
						</Button>
						<Button
							component="a"
							href="/signin/password_signin"
							variant="outlined"
							color="secondary"
							size="lg"
						>
							Login
						</Button>
					</Stack>
				</Stack>

				<Box
					id="features"
					sx={{
						mt: { xs: 5, md: 7 },
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
						gap: 2,
					}}
				>
					{features.map((feature) => {
						const Icon = feature.icon;

						return (
							<Box
								key={feature.title}
								sx={{
									p: 2.25,
									borderRadius: '16px',
									bgcolor: 'rgba(11, 25, 34, 0.86)',
									border: '1px solid rgba(52,179,241,0.16)',
									transition: 'transform 0.22s ease, border-color 0.22s ease',
									'&:hover': {
										transform: 'translateY(-4px)',
										borderColor: 'rgba(52,179,241,0.46)',
									},
								}}
							>
								<Stack spacing={1.1}>
									<Box
										sx={{
											height: 36,
											width: 36,
											borderRadius: '10px',
											display: 'grid',
											placeItems: 'center',
											bgcolor: 'rgba(52,179,241,0.12)',
											color: '#67CCFF',
										}}
									>
										<Icon size={18} />
									</Box>
									<Typography level="title-md" sx={{ color: '#fff' }}>
										{feature.title}
									</Typography>
									<Typography level="body-sm" sx={{ color: '#8DA1AE', lineHeight: 1.55 }}>
										{feature.description}
									</Typography>
								</Stack>
							</Box>
						);
					})}
				</Box>

				<Box
					sx={{
						mt: { xs: 5, md: 7 },
						p: { xs: 2.4, md: 3.5 },
						borderRadius: '20px',
						textAlign: 'center',
						bgcolor: 'rgba(7, 20, 29, 0.92)',
						border: '1px solid rgba(52,179,241,0.32)',
					}}
				>
					<Typography level="h3" sx={{ color: '#fff', mb: 1 }}>
						Build your calm, high-output workflow.
					</Typography>
					<Typography sx={{ color: '#9AAAB6', mb: 2.2 }}>
						One account. One dashboard. Total control.
					</Typography>
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} justifyContent="center">
						<Button component="a" href="/signin/signup" variant="solid">
							Create account
						</Button>
						<Link
							href="/signin/password_signin"
							underline="hover"
							sx={{ color: '#8EDBFF', alignSelf: 'center' }}
						>
							Already have an account? Login
						</Link>
					</Stack>
				</Box>

				<Footer />
			</Container>
		</Box>
	);
}
