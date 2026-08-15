'use client';

import * as React from 'react';
import NextLink from 'next/link';
import {
	Sheet,
	Box,
	Button,
	IconButton,
	Chip,
	Tooltip,
	Typography,
} from '@mui/joy';
import { useRouter, usePathname } from 'next/navigation';
import {
	ChevronLeft,
	CalendarDays,
	Zap,
} from 'lucide-react';
import KronaAiNavIcon from '@/components/krona/KronaAiNavIcon';
import KronaChallengeNavProgress from '@/components/krona/KronaChallengeNavProgress';
import Logo from '@/components/Logo';
import MobileAppTabBar from '@/components/MobileAppTabBar';
import KronaPageNavDropdown from '@/components/krona/KronaPageNavDropdown';
import NavBarTimer from '@/components/NavBarTimer';
import NavBarTimerCenter from '@/components/NavBarTimerCenter';
import UserAccountControls from '@/components/UserAccountControls';
import { useAiChat } from '@/components/ai/AiChatProvider';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import { useTopBarWidth } from '@/hooks/useTopBarWidth';
import { KRONA_COMPACT_TITLE_MIN_PX } from '@/lib/kronaBreakpoints';
import {
	kronaDateChipSx,
	kronaHeaderActionsSx,
	kronaNavBarSx,
	kronaNavTimerControlSx,
	kronaPrimaryButtonSx,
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

const topBarShellSx = {
	position: 'fixed',
	top: 0,
	left: 0,
	right: 'var(--krona-ai-panel-width, 0px)',
	height: 'var(--krona-top-height, 60px)',
	minHeight: 'var(--krona-top-height, 60px)',
	maxHeight: 'var(--krona-top-height, 60px)',
	transition:
		'var(--krona-ai-resize-transition, left 0.36s cubic-bezier(0.22, 1, 0.36, 1), right 0.36s cubic-bezier(0.22, 1, 0.36, 1))',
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
	const { open: aiOpen, toggle: toggleAiChat, hasAccess } = useAiChat();
	const { isMobileNav, contentWidth } = useKronaLayoutMode();
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(navRef);

	const isHome = pathname === '/';
	const showBack = !isHome;
	const pageTitle = greetingLabel || title || '';
	const showCompactTitle =
		!!pageTitle && contentWidth >= KRONA_COMPACT_TITLE_MIN_PX;

	React.useEffect(() => {
		const update = () => {
			setDateLabel(
				new Date().toLocaleDateString('en-US', {
					weekday: 'short',
					month: 'short',
					day: 'numeric',
				}),
			);
		};
		update();
		const id = window.setInterval(update, 60_000);
		return () => window.clearInterval(id);
	}, []);

	const handleBack = () => {
		if (onBack) onBack();
		else router.push('/');
	};

	const backAria =
		backAriaLabel ?? (onBack ? 'Go back' : 'Back to dashboard');

	const renderBackButton = () =>
		showBack ? (
			<IconButton
				size="sm"
				aria-label={backAria}
				onClick={handleBack}
				sx={kronaNavTimerControlSx}
			>
				<ChevronLeft size={20} />
			</IconButton>
		) : null;

	const renderUpgradeButton = () =>
		hasAccess === false ? (
			<Button
				size="sm"
				component={NextLink}
				href="/subscribe"
				aria-label="Upgrade to Pro"
				startDecorator={<Zap size={14} aria-hidden />}
				sx={{
					...kronaPrimaryButtonSx,
					flexShrink: 0,
					px: { xs: 1.25, md: 1.75 },
					minWidth: 0,
					whiteSpace: 'nowrap',
				}}
			>
				<Box component="span" sx={{ display: { xs: 'none', xl: 'inline' } }}>
					Upgrade to Pro
				</Box>
				<Box component="span" sx={{ display: { xs: 'inline', xl: 'none' } }}>
					Upgrade
				</Box>
			</Button>
		) : null;

	return (
		<>
			<Box ref={navRef} sx={topBarShellSx}>
				{/* Compact top bar — bottom tabs own page nav; title only (no page menu). */}
				<Box
					component="header"
					sx={{
						display: isMobileNav ? 'flex' : 'none',
						alignItems: 'center',
						gap: 0.75,
						px: '16px',
						py: 0,
						bgcolor: 'transparent',
						height: '100%',
						minWidth: 0,
					}}
				>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 0.75,
							flexShrink: showCompactTitle ? 1 : 0,
							minWidth: 0,
						}}
					>
						{renderBackButton()}
						{showLogo ? (
							<Box
								component="span"
								data-tour={isHome ? 'dashboard-logo' : undefined}
								sx={{ display: 'inline-flex', flexShrink: 0 }}
							>
								<Logo width={32} height={32} variant="app" />
							</Box>
						) : null}
						{showCompactTitle ? (
							<Typography
								level="title-lg"
								sx={{
									color: 'var(--krona-text)',
									fontSize: { xs: 17, sm: 22 },
									fontWeight: 600,
									overflow: 'hidden',
									textOverflow: 'ellipsis',
									whiteSpace: 'nowrap',
									minWidth: 0,
								}}
							>
								{pageTitle}
							</Typography>
						) : null}
					</Box>

					<Box
						sx={{
							flex: '1 1 0',
							minWidth: 0,
							display: 'flex',
							justifyContent: 'center',
							alignItems: 'center',
							px: 0.5,
						}}
					>
						<NavBarTimer compact />
					</Box>

					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 1.75,
							flexShrink: 0,
						}}
					>
						<Tooltip title={aiOpen ? 'Close Krona AI' : 'Krona AI'}>
							<IconButton
								size="sm"
								variant="plain"
								aria-label={aiOpen ? 'Close Krona AI' : 'Open Krona AI'}
								aria-pressed={aiOpen}
								onClick={toggleAiChat}
								sx={{ ...kronaNavTimerControlSx, flexShrink: 0 }}
							>
								<KronaAiNavIcon size={18} />
							</IconButton>
						</Tooltip>
						{renderUpgradeButton()}
						<UserAccountControls onboardingTourEnabled={isMobileNav} />
					</Box>
				</Box>

				{/* Desktop top bar — page title menu only when bottom tabs are off. */}
				<Sheet
					component="header"
					sx={{
						display: isMobileNav ? 'none' : 'flex',
						alignItems: 'center',
						gap: 1,
						px: { md: '24px', lg: '36px' },
						py: 0,
						bgcolor: 'transparent',
						height: '100%',
						position: 'relative',
						minWidth: 0,
						boxSizing: 'border-box',
					}}
				>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 2,
							justifyContent: 'flex-start',
							flexShrink: 0,
							minWidth: 0,
							maxWidth: '32%',
							pr: 0.5,
							position: 'relative',
							zIndex: 3,
						}}
					>
						{renderBackButton()}
						{showLogo ? (
							<Box
								component="span"
								data-tour={isHome ? 'dashboard-logo' : undefined}
								sx={{ display: 'inline-flex', flexShrink: 0 }}
							>
								<Logo width={32} height={32} variant="app" />
							</Box>
						) : null}
						{pageTitle ? (
							<KronaPageNavDropdown title={pageTitle} />
						) : null}
					</Box>

					{/* Grows between menu and date; timer sits in the true middle of that span */}
					<NavBarTimerCenter
						data-tour={isHome ? 'dashboard-header' : undefined}
						sx={{
							position: 'relative',
							left: 'auto',
							top: 'auto',
							transform: 'none',
							flex: '1 1 0',
							width: 'auto',
							maxWidth: 'none',
							minWidth: 0,
							px: 1,
						}}
					>
						<NavBarTimer />
					</NavBarTimerCenter>

					<Box
						sx={{
							...kronaHeaderActionsSx,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'flex-end',
							flexShrink: 0,
							minWidth: 0,
							pl: 0.5,
						}}
					>
						{!aiOpen ? (
							<Chip
								component={NextLink}
								href={
									hasAccess === false
										? '/subscribe?feature=reminders'
										: '/reminders'
								}
								variant="soft"
								color="neutral"
								startDecorator={<CalendarDays size={16} aria-hidden />}
								aria-label={`Reminders — ${dateLabel || 'today'}`}
								aria-current={pathname === '/reminders' ? 'page' : undefined}
								sx={{
									...kronaDateChipSx,
									background: 'none',
									boxShadow: 'none',
									display: { xs: 'none', lg: 'inline-flex' },
									flexShrink: 0,
									textDecoration: 'none',
									cursor: 'pointer',
									color:
										pathname === '/reminders'
											? 'var(--krona-text)'
											: 'color-mix(in srgb, var(--krona-text) 64%, transparent)',
									transition: 'color 0.15s ease, background-color 0.15s ease',
									'& .MuiChip-label, & .MuiChip-startDecorator': {
										color: 'inherit',
									},
									'&:hover': {
										background: 'var(--krona-overlay-hover)',
										color: 'var(--krona-text)',
									},
								}}
							>
								{dateLabel || '—'}
							</Chip>
						) : null}

						{isHome ? (
							<Box
								sx={{
									display: 'inline-flex',
									alignItems: 'center',
									gap: 3,
									flexShrink: 0,
								}}
							>
								<KronaChallengeNavProgress />
								<Tooltip title={aiOpen ? 'Close Krona AI' : 'Krona AI'}>
									<IconButton
										size="sm"
										variant="plain"
										aria-label={aiOpen ? 'Close Krona AI' : 'Open Krona AI'}
										aria-pressed={aiOpen}
										onClick={toggleAiChat}
										sx={kronaNavTimerControlSx}
									>
										<KronaAiNavIcon size={18} />
									</IconButton>
								</Tooltip>
								{renderUpgradeButton()}
								<UserAccountControls onboardingTourEnabled={!isMobileNav} />
							</Box>
						) : (
							<>
								<KronaChallengeNavProgress />
								<Tooltip title={aiOpen ? 'Close Krona AI' : 'Krona AI'}>
									<IconButton
										size="sm"
										variant="plain"
										aria-label={aiOpen ? 'Close Krona AI' : 'Open Krona AI'}
										aria-pressed={aiOpen}
										onClick={toggleAiChat}
										sx={kronaNavTimerControlSx}
									>
										<KronaAiNavIcon size={18} />
									</IconButton>
								</Tooltip>
								{renderUpgradeButton()}
								<UserAccountControls onboardingTourEnabled={!isMobileNav} />
							</>
						)}
					</Box>
				</Sheet>
			</Box>

			<MobileAppTabBar />
		</>
	);
}
