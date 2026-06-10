'use client';

import * as React from 'react';
import {
	Avatar,
	Box,
	Divider,
	IconButton,
	Menu,
	MenuItem,
	Typography,
} from '@mui/joy';
import { CircleHelp, LogOut, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import ThemeToggle from '@/components/ThemeToggle';
import { supabase } from '@/lib/supabaseClient';
import { defaultAvatarUrl } from '@/lib/defaultAvatar';
import { kronaMenuItemSx, kronaMenuSx } from '@/lib/kronaStyles';

const LOGOUT_RED = '#f87171';

export default function UserAccountControls({
	tourId = 'dashboard-account',
}: {
	tourId?: string;
}) {
	const router = useRouter();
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
					placement="bottom-end"
					modifiers={[
						{
							name: 'offset',
							options: { offset: [0, 20] },
						},
					]}
					sx={{
						...kronaMenuSx,
						minWidth: 220,
						'--List-padding': '8px',
					}}
				>
					<Box sx={{ px: 2, py: 1.25 }}>
						<Typography
							level="title-md"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 700,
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
