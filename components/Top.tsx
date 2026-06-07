'use client';

import * as React from 'react';
import {
	Button,
	Typography,
	Sheet,
	Box,
	IconButton,
	Chip,
} from '@mui/joy';
import { useRouter, usePathname } from 'next/navigation';
import {
	ChevronLeft,
	Menu as MenuIcon,
	CalendarDays,
} from 'lucide-react';
import Logo from '@/components/Logo';
import NavBarTimer from '@/components/NavBarTimer';
import NavBarTimerCenter from '@/components/NavBarTimerCenter';
import { logEventSync } from '@/lib/telemetry';
import UserAccountControls from '@/components/UserAccountControls';
import ThemeToggle from '@/components/ThemeToggle';
import { useTopBarWidth } from '@/hooks/useTopBarWidth';
import { kronaDateChipSx, kronaHeaderActionsSx, kronaNavBarSx } from '@/lib/kronaStyles';

type TopProps = {
	title?: string;
	/** Home dashboard greeting, e.g. "Morning, Alex!" */
	greetingLabel?: string;
	showLogo?: boolean;
};

const navSideSx = {
	flex: '1 1 0',
	minWidth: 0,
	display: 'flex',
	alignItems: 'center',
} as const;

export default function Top({ title = '', greetingLabel, showLogo }: TopProps) {
	const router = useRouter();
	const pathname = usePathname();
	const navRef = React.useRef<HTMLDivElement>(null);
	const [openMenu, setOpenMenu] = React.useState(false);
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(navRef);

	const isHome = pathname === '/';
	const showBack = !isHome;

	const navItems = [
		{ path: '/', label: 'Home' },
		{ path: '/projects', label: 'Projects' },
		{ path: '/notes', label: 'Notes' },
		{ path: '/performance', label: 'Performance' },
		{ path: '/routine', label: 'Routine' },
		{ path: '/reminders', label: 'Reminders' },
		{ path: '/settings', label: 'Settings' },
		{ path: '/help', label: 'Help' },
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
			ref={navRef}
			component="header"
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: 1,
				px: { xs: 2, sm: '36px' },
				py: 0,
				bgcolor: 'transparent',
				height: 'var(--krona-top-height, 60px)',
				minHeight: 'var(--krona-top-height, 60px)',
				maxHeight: 'var(--krona-top-height, 60px)',
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				transition: 'left 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
				zIndex: 1300,
				...kronaNavBarSx,
			}}
		>
			<Box
				sx={{
					...navSideSx,
					gap: { xs: 1, sm: 2 },
					justifyContent: 'flex-start',
					maxWidth: { xs: '30%', sm: '38%' },
					pr: 0.5,
				}}
			>
				{showBack && (
					<IconButton
						size="sm"
						aria-label="Back to dashboard"
						onClick={() => router.push('/')}
						sx={{
							borderRadius: '999px',
							color: 'var(--krona-text)',
							border: '1px solid rgba(255,255,255,0.22)',
							background: 'rgba(255,255,255,0.06)',
							flexShrink: 0,
							'&:hover': { background: 'rgba(255,255,255,0.12)' },
						}}
					>
						<ChevronLeft size={20} />
					</IconButton>
				)}
				{showLogo ? (
					<Logo width={32} height={32} gradient />
				) : null}
				{greetingLabel ? (
					<Typography
						level="title-lg"
						sx={{
							color: 'var(--krona-text)',
							fontSize: { xs: '0.95rem', sm: '1.1rem', md: '1.25rem' },
							fontWeight: 700,
							fontFamily: 'Poppins, sans-serif',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
							minWidth: 0,
						}}
					>
						{greetingLabel}
					</Typography>
				) : title ? (
					<Typography
						level="title-lg"
						sx={{
							color: 'var(--krona-text)',
							fontSize: { xs: 17, sm: 22 },
							fontWeight: 700,
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
							minWidth: 0,
						}}
					>
						{title}
					</Typography>
				) : null}
			</Box>

			<NavBarTimerCenter data-tour={isHome ? 'dashboard-header' : undefined}>
				<NavBarTimer />
			</NavBarTimerCenter>

			<Box
				sx={{
					...navSideSx,
					...kronaHeaderActionsSx,
					justifyContent: 'flex-end',
					maxWidth: { xs: '30%', sm: '38%' },
					pl: 0.5,
				}}
			>
				<Chip
					variant="soft"
					color="neutral"
					startDecorator={<CalendarDays size={16} aria-hidden />}
					sx={{
						...kronaDateChipSx,
						background: 'none',
						fontSize: '16px',
						boxShadow: 'none',
						color: 'var(--krona-text)',
						display: { xs: 'none', md: 'inline-flex' },
						'&:hover': { background: 'none' },
					}}
				>
					{dateLabel || '—'}
				</Chip>

				{isHome ? (
					<Box
						sx={{
							display: { xs: 'inline-flex', sm: 'inline-flex' },
							alignItems: 'center',
							gap: { xs: 1.5, md: 3 },
						}}
					>
						<ThemeToggle />
						<UserAccountControls />
					</Box>
				) : (
					<>
						<Box sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
							<ThemeToggle />
						</Box>

						<Box sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
							<UserAccountControls />
						</Box>

						<IconButton
							size="sm"
							aria-label="Open menu"
							onClick={() => {
								setOpenMenu(true);
								logEventSync('mobile_menu_open');
							}}
							sx={{
								display: { xs: 'inline-flex', sm: 'none' },
								color: 'var(--krona-text)',
								borderRadius: '48px',
								background: '#ffffff24',
								'&:hover': { background: 'rgba(255,255,255,0.08)' },
							}}
						>
							<MenuIcon size={16} />
						</IconButton>
					</>
				)}
			</Box>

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
					boxShadow: 'none',
					zIndex: 1650,
					transform: openMenu ? 'translateX(0)' : 'translateX(-100%)',
					transition: 'transform 300ms ease',
					display: { xs: 'flex', sm: 'none' },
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
					<Typography level="title-md" sx={{ color: 'var(--krona-text)', fontWeight: 700 }}>
						Menu
					</Typography>
					<IconButton
						onClick={() => setOpenMenu(false)}
						size="sm"
						sx={{
							color: 'var(--krona-text)',
							'&:hover': { background: 'rgba(255,255,255,0.08)' },
						}}
					>
						✕
					</IconButton>
				</Box>

				<Box sx={{ px: 2, pb: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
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
									color: isActive ? '#fff' : 'var(--krona-text)',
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
