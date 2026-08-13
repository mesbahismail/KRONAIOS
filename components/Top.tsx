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
	const { isMobileNav } = useKronaLayoutMode();
	const [dateLabel, setDateLabel] = React.useState('');
	useTopBarWidth(navRef);

	const isHome = pathname === '/';
	const showBack = !isHome;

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

	const upgradeButton =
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

	const backButton = showBack ? (
		<IconButton
			size="sm"
			aria-label={
				backAriaLabel ?? (onBack ? 'Go back' : 'Back to dashboard')
			}
			onClick={() => (onBack ? onBack() : router.push('/'))}
			sx={kronaNavTimerControlSx}
		>
			<ChevronLeft size={20} />
		</IconButton>
	) : null;

	return (
		<>
			<Box ref={navRef} sx={topBarShellSx}>
				{/* Mobile top bar — timer centered between logo and AI */}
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
							flexShrink: 0,
						}}
					>
						{backButton}
						{showLogo ? (
							<Logo width={32} height={32} variant="app" />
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
					{upgradeButton}
					<UserAccountControls />
				</Box>

				{/* Web top bar — space-between sides + absolutely centered timer */}
				<Sheet
					component="header"
					sx={{
						display: isMobileNav ? 'none' : 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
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
							<KronaPageNavDropdown title={greetingLabel} />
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
							flexShrink: 0,
						}}
					>
						{!aiOpen ? (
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
									display: { xs: 'none', lg: 'inline-flex' },
									flexShrink: 0,
									textDecoration: 'none',
									cursor: 'pointer',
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
								{upgradeButton}
								<UserAccountControls />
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
								{upgradeButton}
								<UserAccountControls />
							</>
						)}
					</Box>
				</Sheet>
			</Box>

			<MobileAppTabBar />
		</>
	);
}
