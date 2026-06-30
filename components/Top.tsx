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
	MessageSquare,
} from 'lucide-react';
import KronaChallengeNavProgress from '@/components/krona/KronaChallengeNavProgress';
import FeedbackModal from '@/components/FeedbackModal';
import Logo from '@/components/Logo';
import KronaPageNavDropdown from '@/components/krona/KronaPageNavDropdown';
import NavBarTimer from '@/components/NavBarTimer';
import NavBarTimerCenter from '@/components/NavBarTimerCenter';
import { logEventSync } from '@/lib/telemetry';
import UserAccountControls from '@/components/UserAccountControls';
import { useTopBarWidth } from '@/hooks/useTopBarWidth';
import {
	kronaActionDrawerSx,
	kronaDateChipSx,
	kronaHeaderActionsSx,
	kronaNavBarSx,
	kronaNavTimerControlSx,
} from '@/lib/kronaStyles';
import { KRONA_APP_NAV_ITEMS } from '@/lib/kronaAppNav';

type TopProps = {
	title?: string;
	/** Home dashboard greeting, e.g. "Morning, Alex!" */
	greetingLabel?: string;
	showLogo?: boolean;
	/** Override default back navigation (dashboard). */
	onBack?: () => void;
	/** Accessible label for the back control when shown. */
	backAriaLabel?: string;
};

const navSideSx = {
	flex: '1 1 0',
	minWidth: 0,
	display: 'flex',
	alignItems: 'center',
} as const;

export default function Top({
	title = '',
	greetingLabel,
	showLogo,
	onBack,
	backAriaLabel,
}: TopProps) {
	const router = useRouter();
	const pathname = usePathname();
	const navRef = React.useRef<HTMLDivElement>(null);
	const [openMenu, setOpenMenu] = React.useState(false);
	const [feedbackOpen, setFeedbackOpen] = React.useState(false);
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(navRef);

	const isHome = pathname === '/';
	const showBack = !isHome;

	const navItems = KRONA_APP_NAV_ITEMS;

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
						aria-label={
							backAriaLabel ??
							(onBack ? 'Go back' : 'Back to dashboard')
						}
						onClick={() => (onBack ? onBack() : router.push('/'))}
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
				{showLogo ? <Logo width={32} height={32} variant="app" /> : null}
				{greetingLabel ? (
					<Typography
						level="title-lg"
						sx={{
							color: 'var(--krona-text)',
							fontSize: { xs: '0.95rem', sm: '1.1rem', md: '1.25rem' },
							fontWeight: 600,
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
					<KronaPageNavDropdown title={title} />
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
						boxShadow: 'none',
						color: 'var(--krona-text)',
						display: { xs: 'none', md: 'inline-flex' },
						fontFamily: 'Poppins, sans-serif',
						fontSize: { xs: 14, sm: 16 },
						fontWeight: 600,
						'&:hover': { background: 'none' },
						'& .MuiChip-label': {
							pl: 0,
							fontFamily: 'Poppins, sans-serif',
							fontSize: { xs: 14, sm: 16 },
							fontWeight: 600,
						},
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
						<KronaChallengeNavProgress />
						<IconButton
							size="sm"
							variant="plain"
							aria-label="Send feedback"
							onClick={() => setFeedbackOpen(true)}
							sx={kronaNavTimerControlSx}
						>
							<MessageSquare size={18} />
						</IconButton>
						<UserAccountControls />
					</Box>
				) : (
					<>
						<Box sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
							<KronaChallengeNavProgress />
						</Box>

						<IconButton
							size="sm"
							variant="plain"
							aria-label="Send feedback"
							onClick={() => setFeedbackOpen(true)}
							sx={{
								...kronaNavTimerControlSx,
								display: { xs: 'none', sm: 'inline-flex' },
							}}
						>
							<MessageSquare size={18} />
						</IconButton>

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
					borderRadius: '0 16px 16px 0',
					zIndex: 1650,
					transform: openMenu ? 'translateX(0)' : 'translateX(-100%)',
					transition: 'transform 300ms ease',
					display: { xs: 'flex', sm: 'none' },
					flexDirection: 'column',
					overflowY: 'auto',
					...kronaActionDrawerSx,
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
						zIndex: 1,
						...kronaActionDrawerSx,
					}}
				>
					<Typography level="title-md" sx={{ color: 'var(--krona-text)' }}>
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

			<FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
		</Sheet>
	);
}
