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
import { CircleHelp, LogOut, Settings, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function UserAccountControls() {
	const router = useRouter();
	const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
	const open = Boolean(anchorEl);
	const [label, setLabel] = React.useState('');
	const [avatarUrl, setAvatarUrl] = React.useState<string | undefined>();

	React.useEffect(() => {
		(async () => {
			try {
				const supabase = createClient();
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
				setAvatarUrl(av);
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
		const supabase = createClient();
		await supabase.auth.signOut();
		router.push('/landing');
		router.refresh();
	};

	return (
		<>
			<IconButton
				variant="plain"
				size="sm"
				aria-haspopup="true"
				aria-expanded={open ? 'true' : undefined}
				onClick={(e) => setAnchorEl(anchorEl ? null : e.currentTarget)}
				sx={{
					borderRadius: '999px',
					p: 0.25,
					border: '1px solid rgba(255,255,255,0.2)',
					'&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
				}}
			>
				<Avatar
					src={avatarUrl}
					alt=""
					size="sm"
					sx={{ width: 36, height: 36 }}
				>
					{label ? label.slice(0, 1).toUpperCase() : '?'}
				</Avatar>
			</IconButton>
			<Menu
				anchorEl={anchorEl}
				open={open}
				onClose={close}
				placement="bottom-end"
				sx={{
					minWidth: 220,
					background: 'rgba(8, 14, 24, 0.96)',
					border: '1px solid rgba(255,255,255,0.16)',
					color: '#fff',
					backdropFilter: 'blur(10px)',
				}}
			>
				<Box sx={{ px: 2, py: 1.25 }}>
					<Typography level="body-xs" sx={{ color: 'rgba(255,255,255,0.6)' }}>
						Signed in as
					</Typography>
					<Typography level="title-sm" sx={{ color: '#fff', fontWeight: 600 }}>
						{label || '—'}
					</Typography>
				</Box>
				<Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />
				<MenuItem onClick={() => goTo('/profile')} sx={{ color: '#fff' }}>
					<User size={16} style={{ marginRight: 8 }} />
					Profile
				</MenuItem>
				<MenuItem onClick={() => goTo('/settings')} sx={{ color: '#fff' }}>
					<Settings size={16} style={{ marginRight: 8 }} />
					Settings
				</MenuItem>
				<MenuItem onClick={() => goTo('/help')} sx={{ color: '#fff' }}>
					<CircleHelp size={16} style={{ marginRight: 8 }} />
					Help
				</MenuItem>
				<Divider sx={{ borderColor: 'rgba(255,255,255,0.12)' }} />
				<MenuItem color="danger" variant="soft" onClick={handleLogout}>
					<LogOut size={16} style={{ marginRight: 8 }} />
					Log out
				</MenuItem>
			</Menu>
		</>
	);
}
