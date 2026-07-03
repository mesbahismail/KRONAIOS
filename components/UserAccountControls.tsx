'use client';

import * as React from 'react';
import {
	Avatar,
	Box,
	Divider,
	IconButton,
	Menu,
	MenuItem,
	Switch,
	Typography,
} from '@mui/joy';
import { CircleHelp, LogOut, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import ThemeToggle from '@/components/ThemeToggle';
import { useVacationMode } from '@/components/VacationModeContext';
import { supabase } from '@/lib/supabaseClient';
import { defaultAvatarUrl } from '@/lib/defaultAvatar';
import { kronaMenuItemSx, kronaMenuSx } from '@/lib/kronaStyles';

const LOGOUT_RED = '#f87171';
const MOBILE_NAV_MQ = '(max-width: 899px)';

function useMobileNavLayout() {
	const [isMobileNav, setIsMobileNav] = React.useState(false);

	React.useEffect(() => {
		const mq = window.matchMedia(MOBILE_NAV_MQ);
		const sync = () => setIsMobileNav(mq.matches);
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	}, []);

	return isMobileNav;
}

export default function UserAccountControls({
	tourId = 'dashboard-account',
}: {
	tourId?: string;
}) {
	const router = useRouter();
	const isMobileNav = useMobileNavLayout();
	const { active: vacationActive, loading: vacationLoading, setActive: setVacationActive } =
		useVacationMode();
	const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
	const open = Boolean(anchorEl);
	const [label, setLabel] = React.useState('');
	const [avatarUrl, setAvatarUrl] = React.useState<string | undefined>();

	React.useEffect(() => {
		if (!open) return;
		const onPointerDown = (e: PointerEvent) => {
			const target = e.target as HTMLElement | null;
			if (!target) return;
			if (anchorEl?.contains(target)) return;
			if (target.closest('[role="menu"]')) return;
			close();
		};
		document.addEventListener('pointerdown', onPointerDown, true);
		return () => document.removeEventListener('pointerdown', onPointerDown, true);
	}, [open, anchorEl]);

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

	const close = () => setAnchorEl(null);

	const goTo = (path: string) => {
		close();
		router.push(path);
	};

	const handleLogout = async () => {
		close();
		await supabase.auth.signOut();
		router.push('/landing');
		router.refresh();
	};

	return (
		<Box data-tour={tourId} className="krona-header-account" sx={{ display: 'inline-flex' }}>
				<IconButton
					variant="plain"
					size="sm"
					aria-haspopup="true"
					aria-expanded={open ? 'true' : undefined}
					onClick={(e) => setAnchorEl(anchorEl ? null : e.currentTarget)}
					sx={{
						borderRadius: '999px',
						p: 0.25,
						border: '1px solid var(--krona-surface-border)',
						'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
					}}
				>
					<Avatar
						src={avatarUrl}
						alt=""
						size="sm"
						sx={{ width: 36, height: 36, bgcolor: 'transparent' }}
					/>
				</IconButton>
				<Menu
					anchorEl={anchorEl}
					open={open}
					onClose={() => close()}
					placement={isMobileNav ? 'bottom' : 'bottom-end'}
					modifiers={[
						{
							name: 'offset',
							options: { offset: [0, isMobileNav ? 8 : 20] },
						},
						...(isMobileNav
							? [
									{
										name: 'kronaMobileAccountMenu',
										enabled: true,
										phase: 'beforeWrite' as const,
										fn({
											state,
										}: {
											state: {
												styles: { popper: Record<string, string> };
											};
										}) {
											const topHeight = parseInt(
												getComputedStyle(
													document.documentElement,
												).getPropertyValue('--krona-top-height') || '60',
												10,
											);
											state.styles.popper.position = 'fixed';
											state.styles.popper.left = '16px';
											state.styles.popper.right = '16px';
											state.styles.popper.width = 'calc(100vw - 32px)';
											state.styles.popper.maxWidth = 'none';
											state.styles.popper.top = `${topHeight + 8}px`;
											state.styles.popper.transform = 'none';
										},
									},
								]
							: []),
					]}
					sx={{
						...kronaMenuSx,
						minWidth: isMobileNav ? 'calc(100vw - 32px)' : 220,
						...(isMobileNav
							? {
									width: 'calc(100vw - 32px)',
									maxWidth: 'calc(100vw - 32px)',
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
						sx={{ ...kronaMenuItemSx, color: 'var(--krona-text)' }}
					>
						<Settings size={16} style={{ marginRight: 8 }} />
						Account Settings
					</MenuItem>
					<MenuItem
						onClick={() => goTo('/help')}
						sx={{ ...kronaMenuItemSx, color: 'var(--krona-text)' }}
					>
						<CircleHelp size={16} style={{ marginRight: 8 }} />
						Help
					</MenuItem>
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
						<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
							Dark mode
						</Typography>
						<ThemeToggle />
					</Box>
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
						<Box sx={{ minWidth: 0 }}>
							<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
								Vacation mode
							</Typography>
							<Typography
								level="body-xs"
								sx={{ color: 'var(--krona-text-muted)', mt: 0.25, lineHeight: 1.35 }}
							>
								Pause tracking and show empty states
							</Typography>
						</Box>
						<Switch
							checked={vacationActive}
							disabled={vacationLoading}
							onChange={(e) => void setVacationActive(e.target.checked)}
							aria-label="Vacation mode"
							sx={{
								'--Switch-trackWidth': '48px',
								'--Switch-trackHeight': '24px',
								'--Switch-trackRadius': '24px',
								flexShrink: 0,
							}}
						/>
					</Box>
					<Divider sx={{ borderColor: 'var(--krona-surface-border)' }} />
					<MenuItem
						onClick={() => void handleLogout()}
						sx={{
							...kronaMenuItemSx,
							color: LOGOUT_RED,
							'&:hover': { bgcolor: 'rgba(248, 113, 113, 0.12)' },
						}}
					>
						<LogOut size={16} style={{ marginRight: 8, color: LOGOUT_RED }} />
						Log out
					</MenuItem>
				</Menu>
		</Box>
	);
}
