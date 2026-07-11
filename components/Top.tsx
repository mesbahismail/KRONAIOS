'use client';

import * as React from 'react';
import NextLink from 'next/link';
import {
	Typography,
	Sheet,
	Box,
	IconButton,
	Chip,
} from '@mui/joy';
import { useRouter, usePathname } from 'next/navigation';
import {
	ChevronLeft,
	CalendarDays,
	MessageSquare,
} from 'lucide-react';
import KronaChallengeNavProgress from '@/components/krona/KronaChallengeNavProgress';
import FeedbackModal from '@/components/FeedbackModal';
import Logo from '@/components/Logo';
import MobileAppTabBar from '@/components/MobileAppTabBar';
import KronaPageNavDropdown from '@/components/krona/KronaPageNavDropdown';
import NavBarTimer from '@/components/NavBarTimer';
import NavBarTimerCenter from '@/components/NavBarTimerCenter';
import UserAccountControls from '@/components/UserAccountControls';
import { useTopBarWidth } from '@/hooks/useTopBarWidth';
import {
	kronaDateChipSx,
	kronaHeaderActionsSx,
	kronaNavBarSx,
	kronaNavTimerControlSx,
} from '@/lib/kronaStyles';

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

const topBarShellSx = {
	position: 'fixed',
	top: 0,
	left: 0,
	right: 0,
	height: 'var(--krona-top-height, 60px)',
	minHeight: 'var(--krona-top-height, 60px)',
	maxHeight: 'var(--krona-top-height, 60px)',
	transition: 'left 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
	zIndex: 1300,
	...kronaNavBarSx,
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
	const [feedbackOpen, setFeedbackOpen] = React.useState(false);
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(navRef);

	const isHome = pathname === '/';
	const showBack = !isHome;

	React.useEffect(() => {
		setDateLabel(
			new Date().toLocaleDateString('en-US', {
				weekday: 'short',
				month: 'short',
				day: 'numeric',
			}),
		);
	}, []);

	const backButton = showBack ? (
		<IconButton
			size="sm"
			aria-label={
				backAriaLabel ?? (onBack ? 'Go back' : 'Back to dashboard')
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
	) : null;

	return (
		<>
			<Box ref={navRef} sx={topBarShellSx}>
				{/* Mobile top bar */}
				<Box
					component="header"
					sx={{
						display: { xs: 'grid', md: 'none' },
						gridTemplateColumns:
							'minmax(0, 1fr) auto minmax(0, 1fr)',
						alignItems: 'center',
						gap: 0.75,
						px: '16px',
						py: 0,
						bgcolor: 'transparent',
						height: '100%',
					}}
				>
					<Box
						sx={{
							...navSideSx,
							gap: 0.75,
							justifyContent: 'flex-start',
							gridColumn: '1',
						}}
					>
						{backButton}
						{showLogo ? (
							<Logo width={32} height={32} variant="app" />
						) : null}
					</Box>

					<Box
						sx={{
							display: 'flex',
							justifyContent: 'center',
							alignItems: 'center',
							minWidth: 0,
							gridColumn: '2',
							px: 0.5,
						}}
					>
						<NavBarTimer compact />
					</Box>

					<Box
						sx={{
							...navSideSx,
							...kronaHeaderActionsSx,
							justifyContent: 'flex-end',
							gridColumn: '3',
						}}
					>
						<UserAccountControls />
					</Box>
				</Box>

				{/* Web top bar — pre-mobile layout */}
				<Sheet
					component="header"
					sx={{
						display: { xs: 'none', md: 'flex' },
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: 1,
						px: { md: '24px', lg: '36px' },
						py: 0,
						bgcolor: 'transparent',
						height: '100%',
						position: 'relative',
					}}
				>
					<Box
						sx={{
							...navSideSx,
							gap: 2,
							justifyContent: 'flex-start',
							maxWidth: '38%',
							pr: 0.5,
						}}
					>
						{backButton}
						{showLogo ? (
							<Logo width={32} height={32} variant="app" />
						) : null}
						{greetingLabel ? (
							<Typography
								level="title-lg"
								sx={{
									color: 'var(--krona-text)',
									fontSize: { md: '1.1rem', lg: '1.25rem' },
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

					<NavBarTimerCenter
						data-tour={isHome ? 'dashboard-header' : undefined}
					>
						<NavBarTimer />
					</NavBarTimerCenter>

					<Box
						sx={{
							...navSideSx,
							...kronaHeaderActionsSx,
							justifyContent: 'flex-end',
							maxWidth: '38%',
							pl: 0.5,
						}}
					>
						<Chip
							component={NextLink}
							href="/reminders"
							variant="soft"
							color="neutral"
							startDecorator={<CalendarDays size={16} aria-hidden />}
							aria-label={`Reminders — ${dateLabel || 'today'}`}
							sx={{
								...kronaDateChipSx,
								background: 'none',
								boxShadow: 'none',
								color: 'var(--krona-text)',
								display: { xs: 'none', lg: 'inline-flex' },
								fontFamily: 'Poppins, sans-serif',
								fontSize: 16,
								fontWeight: 600,
								textDecoration: 'none',
								cursor: 'pointer',
								'&:hover': {
									background: 'rgba(255, 255, 255, 0.08)',
									color: 'var(--krona-text)',
								},
								'& .MuiChip-label': {
									pl: 0,
									fontFamily: 'Poppins, sans-serif',
									fontSize: 16,
									fontWeight: 600,
								},
							}}
						>
							{dateLabel || '—'}
						</Chip>

						{isHome ? (
							<Box
								sx={{
									display: 'inline-flex',
									alignItems: 'center',
									gap: 3,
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
							</>
						)}
					</Box>
				</Sheet>
			</Box>

			<MobileAppTabBar />
			<FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
		</>
	);
}
