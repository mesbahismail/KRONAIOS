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
import { Menu as MenuIcon } from 'lucide-react';
import { usePomodoro } from './PomodoroContext';
import PomodoroMiniWidget from './PomodoroMiniWidget';
import { logEventSync } from '@/lib/telemetry';

type TopProps = {
	title?: string;
};

export default function Top({ title = 'Timer' }: TopProps) {
	const router = useRouter();
	const pathname = usePathname();
	const [openMenu, setOpenMenu] = React.useState(false);
	const [dateLabel, setDateLabel] = React.useState('');

	// This ensures the component is always in sync with the main Pomodoro timer
	usePomodoro();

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

	React.useEffect(() => {
		setDateLabel(
			new Date().toLocaleDateString('en-US', {
				weekday: 'short',
				month: 'short',
				day: 'numeric',
			}),
		);
	}, []);

	// Close on Escape
	React.useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				setOpenMenu(false);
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
					px: '36px',
				py: 0,
				bgcolor: 'transparent',
				height: '60px',
				minHeight: '60px',
				maxHeight: '60px',
					position: 'fixed',
					top: 0,
					left: { xs: 0, md: 'var(--krona-sidemenu-width, 0px)' },
					right: 0,
					transition: 'left 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
					borderBottom: '1px solid rgba(255,255,255,0.24)',
					zIndex: 1300,
				background: 'rgba(24,24,28,0.42)',
				backdropFilter: 'blur(20px) saturate(160%)',
				WebkitBackdropFilter: 'blur(20px) saturate(160%)',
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

			{/* Sliding menu with navigation */}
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
											? 'var(--krona-accent-gradient-hover)'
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
			</Box>
		</Sheet>
	);
}
