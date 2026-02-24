'use client';

import * as React from 'react';
import {
	Stack,
	Button,
	Typography,
	Sheet,
	Avatar,
	Box,
	IconButton,
	List,
	ListItem,
	ListItemButton,
	ListItemContent,
	ListItemDecorator,
	Menu,
	Chip,
	ToggleButtonGroup,
} from '@mui/joy';
import { useRouter, usePathname } from 'next/navigation';
import Link from '@mui/joy/Link';
import {
	ChevronLeft,
	Clock,
	FileText,
	BarChart3,
	Calendar,
	FileCheck,
	DollarSign,
	Bell,
	MessageSquare,
	Lightbulb,
	Settings,
	Sun,
	Moon as MoonIcon,
} from 'lucide-react';
import Logo from './Logo';
import { Menu as MenuIcon, PaintRoller } from 'lucide-react';
import { usePomodoro } from './PomodoroContext';
import PomodoroMiniWidget from './PomodoroMiniWidget';
import { logEventSync } from '@/lib/telemetry';

type TopProps = {
	title?: string;
};

// Video preview component with proper autoplay
function VideoPreview({
	src,
	isSelected,
}: {
	src: string;
	isSelected: boolean;
}) {
	const videoRef = React.useRef<HTMLVideoElement>(null);

	React.useEffect(() => {
		const video = videoRef.current;
		if (video) {
			// Force play when component mounts or src changes
			const playPromise = video.play();
			if (playPromise !== undefined) {
				playPromise.catch((error) => {
					// Auto-play was prevented, this is okay
					console.log('Video autoplay prevented:', error);
				});
			}
		}
	}, [src]);

	return (
		<video
			ref={videoRef}
			src={src}
			style={{
				width: '100%',
				height: '100%',
				objectFit: 'cover',
				display: 'block',
			}}
			muted
			loop
			playsInline
			autoPlay
			preload="auto"
		/>
	);
}

export default function Top({ title = 'Timer' }: TopProps) {
	const router = useRouter();
	const pathname = usePathname();
	const [openBg, setOpenBg] = React.useState(false);
	const [selected, setSelected] = React.useState<string>('/background-1.mp4');
	const [openMenu, setOpenMenu] = React.useState(false);
	const [dateLabel, setDateLabel] = React.useState('');

	// This ensures the component is always in sync with the main Pomodoro timer
	usePomodoro();

	// Use your mp4 backgrounds
	const backgrounds = [
		'/background-1.mp4',
		'/background-2.mp4',
		'/background-3.mp4',
		'/background-4.mp4',
	];

	// Mobile nav items (mirror Sidemenu)
	const navItems = [
		{ path: '/timer', label: 'Timer' },
		{ path: '/projects', label: 'Projects' },
		{ path: '/boost', label: 'Boost' },
		{ path: '/performance', label: 'Performance' },
		{ path: '/routine', label: 'Routine' },
		{ path: '/invoices', label: 'Invoices' },
		{ path: '/finances', label: 'Finances' },
		{ path: '/reminders', label: 'Reminders' },
	];

	// Load saved background on mount
	React.useEffect(() => {
		const saved = localStorage.getItem('krona:background');
		if (saved) {
			setSelected(saved);
		}
	}, []);

	React.useEffect(() => {
		setDateLabel(
			new Date().toLocaleDateString('en-US', {
				weekday: 'short',
				month: 'short',
				day: 'numeric',
			}),
		);
	}, []);

	// Notify other parts of the app (e.g. your <Background/> component)
	const applyBackground = React.useCallback((src: string) => {
		setSelected(src);
		localStorage.setItem('krona:background', src);
		// Dispatch custom event; your Background component can listen for this
		window.dispatchEvent(
			new CustomEvent('krona:backgroundApply', { detail: { src } }),
		);
		setOpenMenu(false);
		setOpenBg(false);
		logEventSync('background_change', { src });
	}, []);

	// Close on Escape
	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				setOpenMenu(false);
				setOpenBg(false);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	return (
		<Sheet
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				px: { xs: 2, md: 3 },
				py: 2.5,
				borderBottom: '1px solid rgba(255,255,255,0.24)',
				bgcolor: 'transparent',
				height: '72px',
				minHeight: '72px',
				maxHeight: '72px',
				position: 'fixed',
				top: 0,
				left: 'var(--krona-sidemenu-width, 0px)',
				right: 0,
				zIndex: 1300,
				backdropFilter: 'blur(6px)',
				WebkitBackdropFilter: 'blur(6px)',
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
				<Typography
					level="title-lg"
					sx={{ color: '#fff', fontSize: { xs: 18, sm: 22 } }}
				>
					{title}
				</Typography>
			</Box>

			<Box sx={{ display: 'block' }}>
				<PomodoroMiniWidget />
			</Box>

			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: { xs: 1.5, md: '40px' },
				}}
			>
				<Chip
					variant="soft"
					color="neutral"
					startDecorator={<span>🗓️</span>}
					sx={{
						background: 'none',
						fontSize: '16px',
						boxShadow: 'none',
						color: '#fff',
						display: { xs: 'none', sm: 'inline-flex' },
						'&:hover': { background: 'none' },
					}}
				>
					{dateLabel || '—'}
				</Chip>

				{/* Desktop: Change background */}
				<IconButton
					size="sm"
					aria-label="Change background"
					onClick={() => setOpenBg(true)}
					sx={{
						display: { xs: 'none', md: 'inline-flex' },
						color: '#fff',
						borderRadius: '48px',
						background: '#ffffff24',
						'&:hover': { background: 'rgba(255,255,255,0.08)' },
					}}
				>
					<PaintRoller size={16} />
				</IconButton>

				{/* Mobile: Menu */}
				<IconButton
					size="sm"
					aria-label="Open menu"
					onClick={() => {
						setOpenMenu(true);
						logEventSync('mobile_menu_open');
					}}
					sx={{
						display: { xs: 'inline-flex', md: 'none' },
						color: '#fff',
						borderRadius: '48px',
						background: '#ffffff24',
						'&:hover': { background: 'rgba(255,255,255,0.08)' },
					}}
				>
					<MenuIcon size={16} />
				</IconButton>
			</Box>

			{/* Menu backdrop */}
			{openMenu && (
				<Box
					onClick={() => setOpenMenu(false)}
					sx={{
						position: 'fixed',
						inset: 0,
						bgcolor: 'rgba(0,0,0,0.4)',
						zIndex: 1600,
						display: 'block',
					}}
				/>
			)}

			{/* Sliding menu with navigation and background picker */}
			<Box
				role="dialog"
				aria-hidden={!openMenu}
				sx={{
					position: 'fixed',
					top: 0,
					left: 0,
					height: '100vh',
					width: { xs: '85vw', sm: '60vw' },
					maxWidth: 420,
					bgcolor: 'rgba(113,90,123,0.24)',
					backdropFilter: 'blur(16px)',
					WebkitBackdropFilter: 'blur(16px)',
					boxShadow: 'xl',
					zIndex: 1650,
					transform: openMenu ? 'translateX(0)' : 'translateX(-100%)',
					transition: 'transform 300ms ease',
					display: { xs: 'flex', md: 'none' },
					flexDirection: 'column',
					overflowY: 'auto',
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1,
						p: 3,
						pb: 2,
						position: 'sticky',
						top: 0,
						bgcolor: 'rgba(113,90,123,0.24)',
						backdropFilter: 'blur(16px)',
						WebkitBackdropFilter: 'blur(16px)',
						zIndex: 1,
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
						<Logo />
						<Typography
							level="title-md"
							sx={{ color: '#fff', fontWeight: 700 }}
						>
							KRONA
						</Typography>
					</Box>
					<IconButton
						onClick={() => setOpenMenu(false)}
						size="sm"
						sx={{
							color: '#fff',
							'&:hover': { background: 'rgba(255,255,255,0.08)' },
						}}
					>
						✕
					</IconButton>
				</Box>

				<Box
					sx={{
						display: 'flex',
						flexDirection: 'column',
						gap: 1,
						px: 2,
						pb: 1,
					}}
				>
					{navItems.map(({ path, label }) => {
						const isActive = pathname === path;
						return (
							<Button
								key={path}
								onClick={() => {
									setOpenMenu(false);
									router.push(path);
								}}
								variant={isActive ? 'solid' : 'plain'}
								sx={{
									justifyContent: 'flex-start',
									borderRadius: '40px',
									height: 48,
									color: '#fff',
									background: isActive
										? 'var(--krona-accent-gradient)'
										: 'transparent',
									'&:hover': {
										background: isActive
											? 'var(--krona-accent-gradient)'
											: 'rgba(255,255,255,0.08)',
									},
								}}
								fullWidth
							>
								{label}
							</Button>
						);
					})}
				</Box>
				<Box sx={{ px: 3, pb: 3 }}>
					<Typography
						level="title-md"
						sx={{ color: '#fff', fontWeight: 700, mb: 1 }}
					>
						Change Background
					</Typography>
					<Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 1.5 }}>
						{backgrounds.map((src, idx) => (
							<Box
								key={src}
								onClick={() => applyBackground(src)}
								sx={{
									borderRadius: '8px',
									overflow: 'hidden',
									cursor: 'pointer',
									border:
										selected === src
											? '2px solid #6061F3'
											: '1px solid rgba(255,255,255,0.24)',
									transition: 'transform 160ms ease, box-shadow 160ms ease',
									'&:hover': {
										transform: 'scale(1.01)',
										borderColor: '#6061F3',
									},
									background: '#222',
									height: 110,
									position: 'relative',
								}}
							>
								<VideoPreview src={src} isSelected={selected === src} />
								<Box
									sx={{
										position: 'absolute',
										bottom: 6,
										left: 6,
										px: 1,
										py: 0.25,
										borderRadius: '6px',
										bgcolor: 'rgba(0,0,0,0.6)',
										backdropFilter: 'blur(8px)',
									}}
								>
									<Typography
										level="body-sm"
										sx={{ color: '#fff', fontWeight: 600 }}
									>
										Background {idx + 1}
									</Typography>
								</Box>
								{selected === src && (
									<Box
										sx={{
											position: 'absolute',
											top: 6,
											right: 6,
											width: 22,
											height: 22,
											borderRadius: '50%',
											bgcolor: '#6061F3',
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											color: '#fff',
											fontSize: 13,
										}}
									>
										✓
									</Box>
								)}
							</Box>
						))}
					</Box>
				</Box>
			</Box>

			{/* Desktop background drawer */}
			{openBg && (
				<Box
					onClick={() => setOpenBg(false)}
					sx={{
						position: 'fixed',
						inset: 0,
						bgcolor: 'rgba(0,0,0,0.4)',
						zIndex: 1600,
						display: { xs: 'none', md: 'block' },
					}}
				/>
			)}
			<Box
				role="dialog"
				aria-hidden={!openBg}
				sx={{
					position: 'fixed',
					top: 0,
					right: 0,
					height: '100vh',
					width: { md: '32vw', lg: '24vw' },
					maxWidth: 420,
					bgcolor: 'rgba(113,90,123,0.24)',
					backdropFilter: 'blur(16px)',
					WebkitBackdropFilter: 'blur(16px)',
					boxShadow: 'xl',
					zIndex: 1650,
					transform: openBg ? 'translateX(0)' : 'translateX(100%)',
					transition: 'transform 300ms ease',
					display: { xs: 'none', md: 'flex' },
					flexDirection: 'column',
					overflowY: 'auto',
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1,
						p: 3,
						pb: 2,
						position: 'sticky',
						top: 0,
						bgcolor: 'rgba(113,90,123,0.24)',
						backdropFilter: 'blur(16px)',
						WebkitBackdropFilter: 'blur(16px)',
						zIndex: 1,
					}}
				>
					<Typography level="title-md" sx={{ color: '#fff' }}>
						Choose Background
					</Typography>
					<IconButton
						onClick={() => setOpenBg(false)}
						size="sm"
						sx={{
							color: '#fff',
							'&:hover': { background: 'rgba(255,255,255,0.08)' },
						}}
					>
						✕
					</IconButton>
				</Box>
				<Box
					sx={{
						px: 3,
						pb: 3,
						pt: 1,
						display: 'flex',
						flexDirection: 'column',
						gap: 2,
					}}
				>
					{backgrounds.map((src, idx) => (
						<Box
							key={src}
							onClick={() => applyBackground(src)}
							sx={{
								borderRadius: '8px',
								overflow: 'hidden',
								cursor: 'pointer',
								border:
									selected === src
										? '2px solid #6061F3'
										: '1px solid rgba(255,255,255,0.24)',
								transition: 'transform 160ms ease, box-shadow 160ms ease',
								'&:hover': { transform: 'scale(1.02)', borderColor: '#6061F3' },
								background: '#222',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								height: 140,
								position: 'relative',
							}}
						>
							<VideoPreview src={src} isSelected={selected === src} />
							<Box
								sx={{
									position: 'absolute',
									bottom: 8,
									left: 8,
									px: 1.5,
									py: 0.5,
									borderRadius: '8px',
									bgcolor: 'rgba(0,0,0,0.6)',
									backdropFilter: 'blur(8px)',
								}}
							>
								<Typography
									level="body-sm"
									sx={{ color: '#fff', fontWeight: 600 }}
								>
									Background {idx + 1}
								</Typography>
							</Box>
							{selected === src && (
								<Box
									sx={{
										position: 'absolute',
										top: 8,
										right: 8,
										width: 24,
										height: 24,
										borderRadius: '50%',
										bgcolor: '#6061F3',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										color: '#fff',
										fontSize: 14,
									}}
								>
									✓
								</Box>
							)}
						</Box>
					))}
				</Box>
			</Box>
		</Sheet>
	);
}
