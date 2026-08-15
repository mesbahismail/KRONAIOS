'use client';

import * as React from 'react';
import type { Modifier, ModifierArguments } from '@popperjs/core';
import {
	Avatar,
	Box,
	Divider,
	IconButton,
	Menu,
	MenuItem,
	Typography,
} from '@mui/joy';
import {
	Briefcase,
	CircleHelp,
	Handshake,
	LogOut,
	MessageSquare,
	Settings,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import FeedbackModal from '@/components/FeedbackModal';
import KronaThemePicker from '@/components/KronaThemePicker';
import KronaSwitch from '@/components/krona/KronaSwitch';
import { useVacationMode } from '@/components/VacationModeContext';
import { supabase } from '@/lib/supabaseClient';
import { defaultAvatarUrl } from '@/lib/defaultAvatar';
import { isKronaOfficeOwner } from '@/lib/kronaOffice';
import { kronaMenuItemSx, kronaMenuSx } from '@/lib/kronaStyles';
import { LEMON_AFFILIATE_URL } from '@/lib/lemonsqueezyConfig';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import { ONBOARDING_ACCOUNT_MENU_EVENT } from '@/lib/onboarding';

const LOGOUT_RED = '#f87171';

const kronaMobileAccountMenuModifier: Modifier<
	'kronaMobileAccountMenu',
	Record<string, unknown>
> = {
	name: 'kronaMobileAccountMenu',
	enabled: true,
	phase: 'beforeWrite',
	fn({ state }: ModifierArguments<Record<string, unknown>>) {
		const popper = state.styles.popper;
		const rootStyles = getComputedStyle(document.documentElement);
		const topHeight = parseInt(
			rootStyles.getPropertyValue('--krona-top-height') || '60',
			10,
		);
		const aiPanelWidth =
			rootStyles.getPropertyValue('--krona-ai-panel-width').trim() || '0px';
		popper.position = 'fixed';
		popper.left = '16px';
		// Stay within the content column — never cover the AI sidebar.
		popper.right = `calc(${aiPanelWidth} + 16px)`;
		popper.width = 'auto';
		popper.maxWidth = 'none';
		popper.top = `${topHeight + 8}px`;
		popper.transform = 'none';
	},
};

export default function UserAccountControls({
	tourId = 'dashboard-account',
	onboardingTourEnabled = true,
}: {
	tourId?: string;
	/** Only the currently visible top-bar instance should react to tour events. */
	onboardingTourEnabled?: boolean;
}) {
	const router = useRouter();
	const { mode } = useKronaLayoutMode();
	/* Full-bleed menu only on the phone layout — tablet keeps a compact menu even
	 * when the bottom tab bar is showing. */
	const stretchAccountMenu = mode === 'mobile';
	const { active: vacationActive, setActive: setVacationActive } =
		useVacationMode();
	const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
	const open = Boolean(anchorEl);
	const [feedbackOpen, setFeedbackOpen] = React.useState(false);
	const [label, setLabel] = React.useState('');
	const [avatarUrl, setAvatarUrl] = React.useState<string | undefined>();
	const [showOffice, setShowOffice] = React.useState(false);
	const buttonRef = React.useRef<HTMLButtonElement>(null);
	const close = React.useCallback(() => setAnchorEl(null), []);

	React.useEffect(() => {
		if (!onboardingTourEnabled) close();
	}, [close, onboardingTourEnabled]);

	React.useEffect(() => {
		if (!onboardingTourEnabled) return;
		const onTourMenu = (event: Event) => {
			const detail = (event as CustomEvent<{ open?: boolean }>).detail;
			if (detail?.open) {
				if (buttonRef.current) setAnchorEl(buttonRef.current);
			} else {
				close();
			}
		};
		window.addEventListener(ONBOARDING_ACCOUNT_MENU_EVENT, onTourMenu);
		return () =>
			window.removeEventListener(ONBOARDING_ACCOUNT_MENU_EVENT, onTourMenu);
	}, [close, onboardingTourEnabled]);

	React.useEffect(() => {
		if (!open) return;
		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as HTMLElement | null;
			if (!target) return;
			if (anchorEl?.contains(target)) return;
			if (target.closest('[role="menu"]')) return;
			/* Keep menu open while the onboarding spotlight is active. */
			if (document.documentElement.dataset.kronaOnboarding === 'true') return;
			close();
		};
		document.addEventListener('pointerdown', onPointerDown, true);
		return () => document.removeEventListener('pointerdown', onPointerDown, true);
	}, [open, anchorEl, close]);

	React.useEffect(() => {
		(async () => {
			try {
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;
				const meta = user.user_metadata as Record<string, unknown> | undefined;
				const full =
					(typeof meta?.full_name === 'string' && meta.full_name) ||
					(typeof meta?.name === 'string' && meta.name) ||
					'';
				const first =
					(typeof meta?.first_name === 'string' && meta.first_name) || '';
				const last =
					(typeof meta?.last_name === 'string' && meta.last_name) || '';
				const fromParts = `${first} ${last}`.trim();
				const email = user.email ?? '';
				setLabel(
					full || fromParts || email.split('@')[0] || 'Account',
				);
				setShowOffice(isKronaOfficeOwner(email));
				const av =
					(typeof meta?.avatar_url === 'string' && meta.avatar_url) ||
					(typeof meta?.picture === 'string' && meta.picture) ||
					undefined;
				setAvatarUrl(av || defaultAvatarUrl(user.id || email));
			} catch {
				/* ignore */
			}
		})();
	}, []);

	const goTo = (path: string) => {
		close();
		router.push(path);
	};

	const handleLogout = async () => {
		close();
		if (typeof document !== 'undefined') {
			document.title = 'Krona';
		}
		await supabase.auth.signOut();
		router.push('/');
		router.refresh();
	};

	return (
		<Box
			data-tour={onboardingTourEnabled ? tourId : undefined}
			className="krona-header-account"
			sx={{ display: 'inline-flex', flexShrink: 0 }}
		>
				<IconButton
					ref={buttonRef}
					data-tour={
						onboardingTourEnabled ? 'dashboard-profile-thumbnail' : undefined
					}
					variant="plain"
					size="sm"
					aria-haspopup="true"
					aria-expanded={open ? 'true' : undefined}
					onClick={(e) => setAnchorEl(anchorEl ? null : e.currentTarget)}
					sx={{
						borderRadius: '999px',
						p: 0,
						flexShrink: 0,
						border: '1px solid var(--krona-surface-border)',
						// Match Krona AI nav control size on mobile; keep a slightly
						// larger tap target on desktop.
						width: {
							xs: 'var(--krona-control-height)',
							md: 40,
						},
						height: {
							xs: 'var(--krona-control-height)',
							md: 40,
						},
						minWidth: {
							xs: 'var(--krona-control-height)',
							md: 40,
						},
						minHeight: {
							xs: 'var(--krona-control-height)',
							md: 40,
						},
						'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
					}}
				>
					<Avatar
						src={avatarUrl}
						alt=""
						size="sm"
						sx={{
							width: {
								xs: 'calc(var(--krona-control-height) - 2px)',
								md: 36,
							},
							height: {
								xs: 'calc(var(--krona-control-height) - 2px)',
								md: 36,
							},
							bgcolor: 'transparent',
						}}
					/>
				</IconButton>
				<Menu
					anchorEl={anchorEl}
					open={open}
					onClose={() => close()}
					placement={stretchAccountMenu ? 'bottom' : 'bottom-end'}
					modifiers={[
						{
							name: 'offset',
							options: { offset: [0, stretchAccountMenu ? 8 : 20] },
						},
						...(stretchAccountMenu ? [kronaMobileAccountMenuModifier] : []),
					]}
					sx={{
						...kronaMenuSx,
						minWidth: stretchAccountMenu
							? 'calc(100vw - var(--krona-ai-panel-width, 0px) - 32px)'
							: 264,
						...(stretchAccountMenu
							? {
									width: 'calc(100vw - var(--krona-ai-panel-width, 0px) - 32px)',
									maxWidth:
										'calc(100vw - var(--krona-ai-panel-width, 0px) - 32px)',
								}
							: {}),
						'--List-padding': '8px',
					}}
				>
					<Box sx={{ px: 2, py: 1.25 }}>
						<Typography
							level="title-md"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 600,
								fontSize: '1.125rem',
								lineHeight: 1.3,
							}}
						>
							{label || '—'}
						</Typography>
					</Box>
					<Divider sx={{ borderColor: 'var(--krona-surface-border)' }} />
					<MenuItem
						onClick={() => goTo('/settings?tab=account')}
						sx={{
							...kronaMenuItemSx,
							color: 'var(--krona-text)',
							fontSize: '14px',
						}}
					>
						<Settings size={14} style={{ marginRight: 8 }} />
						Account Settings
					</MenuItem>
					{showOffice ? (
						<MenuItem
							onClick={() => goTo('/office')}
							sx={{
								...kronaMenuItemSx,
								color: 'var(--krona-text)',
								fontSize: '14px',
							}}
						>
							<Briefcase size={14} style={{ marginRight: 8 }} />
							Krona Office
						</MenuItem>
					) : null}
					<MenuItem
						onClick={() => goTo('/help')}
						sx={{
							...kronaMenuItemSx,
							color: 'var(--krona-text)',
							fontSize: '14px',
						}}
					>
						<CircleHelp size={14} style={{ marginRight: 8 }} />
						Help Center
					</MenuItem>
					<MenuItem
						onClick={() => {
							close();
							setFeedbackOpen(true);
						}}
						sx={{
							...kronaMenuItemSx,
							color: 'var(--krona-text)',
							fontSize: '14px',
						}}
					>
						<MessageSquare size={14} style={{ marginRight: 8 }} />
						Feedback
					</MenuItem>
					<MenuItem
						component="a"
						href={LEMON_AFFILIATE_URL}
						target="_blank"
						rel="noopener noreferrer"
						onClick={() => close()}
						sx={{
							...kronaMenuItemSx,
							color: 'var(--krona-text)',
							fontSize: '14px',
						}}
					>
						<Handshake size={14} style={{ marginRight: 8 }} />
						Affiliate program
					</MenuItem>
					<Divider sx={{ borderColor: 'var(--krona-surface-border)' }} />
					<KronaThemePicker />
					<Divider sx={{ borderColor: 'var(--krona-surface-border)' }} />
					<Box
						sx={{
							px: 2,
							py: 1.25,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: 2,
						}}
						onClick={(e) => e.stopPropagation()}
					>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text)', fontSize: '14px' }}
						>
							Vacation mode
						</Typography>
						<KronaSwitch
							checked={vacationActive}
							onChange={(next) => void setVacationActive(next)}
							aria-label="Vacation mode"
						/>
					</Box>
					<Divider sx={{ borderColor: 'var(--krona-surface-border)' }} />
					<MenuItem
						onClick={() => void handleLogout()}
						sx={{
							...kronaMenuItemSx,
							fontSize: '14px',
							color: LOGOUT_RED,
							'&:hover': { bgcolor: 'rgba(248, 113, 113, 0.12)' },
						}}
					>
						<LogOut size={14} style={{ marginRight: 8, color: LOGOUT_RED }} />
						Log out
					</MenuItem>
				</Menu>
				<FeedbackModal
					open={feedbackOpen}
					onClose={() => setFeedbackOpen(false)}
				/>
		</Box>
	);
}
