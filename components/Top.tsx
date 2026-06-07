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
import PomodoroMiniWidget from './PomodoroMiniWidget';
import { logEventSync } from '@/lib/telemetry';
import UserAccountControls from '@/components/UserAccountControls';
import ThemeToggle from '@/components/ThemeToggle';
import { useTopBarWidth } from '@/hooks/useTopBarWidth';
import { kronaDateChipSx, kronaHeaderActionsSx, kronaNavBarSx } from '@/lib/kronaStyles';

type TopProps = {
	title?: string;
};

export default function Top({ title = '' }: TopProps) {
	const router = useRouter();
	const pathname = usePathname();
	const navRef = React.useRef<HTMLDivElement>(null);
	const [openMenu, setOpenMenu] = React.useState(false);
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(navRef);

	const showBack = pathname !== '/';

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
			sx={{
				display: 'grid',
				gridTemplateColumns: {
					xs: 'auto 1fr auto',
					sm: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)',
				},
				alignItems: 'center',
				gap: { xs: 1, sm: 2 },
				px: { xs: 2, sm: '36px' },
				py: 0,
				bgcolor: 'transparent',
				height: '60px',
				minHeight: '60px',
				maxHeight: '60px',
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
					display: 'flex',
					alignItems: 'center',
					gap: 2,
					minWidth: 0,
					justifySelf: 'start',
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
							'&:hover': { background: 'rgba(255,255,255,0.12)' },
						}}
					>
						<ChevronLeft size={20} />
					</IconButton>
				)}
				<Typography
					level="title-lg"
					sx={{
						color: 'var(--krona-text)',
						fontSize: { xs: 17, sm: 22 },
						fontWeight: 700,
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
					}}
				>
					{title}
				</Typography>
			</Box>

			<Box
				sx={{
					display: { xs: 'none', sm: 'flex' },
					justifyContent: 'center',
					minWidth: 0,
					width: '100%',
					maxWidth: '100%',
					justifySelf: 'center',
				}}
			>
				<PomodoroMiniWidget />
			</Box>

			<Box sx={{ ...kronaHeaderActionsSx, justifySelf: 'end' }}>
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
					<Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
						<PomodoroMiniWidget />
					</Box>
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
