'use client';

import * as React from 'react';
import {
	Typography,
	Sheet,
	Avatar,
	Box,
	IconButton,
	List,
	ListItem,
	ListItemButton,
	ListItemContent,
	ListItemDecorator,
	Menu,
	MenuItem,
	Divider,
} from '@mui/joy';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import {
	ChevronLeft,
	Clock,
	BarChart3,
	Calendar,
	FileCheck,
	DollarSign,
	Bell,
	Settings,
	Zap,
	Folder,
	User,
	CircleHelp,
	LogOut,
} from 'lucide-react';
import Logo from './Logo';

function usePersistentCollapsedState(
	key = 'sidemenu-collapsed',
	initial = true,
) {
	const [collapsed, setCollapsed] = React.useState<boolean>(() => {
		if (typeof window === 'undefined') return initial;
		try {
			const stored = window.localStorage.getItem(key);
			return stored !== null ? stored === 'true' : initial;
		} catch {
			return initial;
		}
	});

	React.useEffect(() => {
		try {
			window.localStorage.setItem(key, collapsed ? 'true' : 'false');
		} catch {}
	}, [collapsed, key]);

	return [collapsed, setCollapsed] as const;
}

const SIDEMENU_WIDTH_COLLAPSED = 80;
const SIDEMENU_WIDTH_EXPANDED = 304;
const SIDEMENU_SIDE_PADDING = 16;
const TOP_ROW_HEIGHT = 48;
const PROFILE_ROW_HEIGHT = 48;
const NAV_ITEM_SIZE = 48;
const NAV_TEXT_MAX_WIDTH = 180;
const LOGO_SIZE_EXPANDED = 34;
const LOGO_SIZE_COLLAPSED = 34;
const AVATAR_SIZE = 44;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const TRANSITION = `0.36s ${EASE}`;

export default function Sidemenu() {
	const router = useRouter();
	const pathname = usePathname();
	const supabase = createClient();

	const [collapsed, setCollapsed] = usePersistentCollapsedState();
	const [menuAnchorEl, setMenuAnchorEl] = React.useState<HTMLElement | null>(
		null,
	);
	const userMenuOpen = Boolean(menuAnchorEl);

	const navItems = [
		{ path: '/timer', icon: <Clock size={20} />, label: 'Timer' },
		{ path: '/projects', icon: <Folder size={20} />, label: 'Projects' },
		{ path: '/boost', icon: <Zap size={20} />, label: 'Boost' },
		{ path: '/performance', icon: <BarChart3 size={20} />, label: 'Performance' },
		{ path: '/routine', icon: <Calendar size={20} />, label: 'Routine' },
		{ path: '/invoices', icon: <FileCheck size={20} />, label: 'Invoices' },
		{ path: '/finances', icon: <DollarSign size={20} />, label: 'Finances' },
		{ path: '/reminders', icon: <Bell size={20} />, label: 'Reminders' },
	];

	React.useLayoutEffect(() => {
		const setVar = () => {
			const isDesktop =
				typeof window !== 'undefined' ? window.innerWidth >= 900 : true;
			const width = isDesktop
				? collapsed
					? SIDEMENU_WIDTH_COLLAPSED
					: SIDEMENU_WIDTH_EXPANDED
				: 0;
			document.documentElement.style.setProperty(
				'--krona-sidemenu-width',
				`${width}px`,
			);
		};
		setVar();
		window.addEventListener('resize', setVar);
		return () => window.removeEventListener('resize', setVar);
	}, [collapsed]);

	const openUserMenu = (event: React.MouseEvent<HTMLElement>) => {
		setMenuAnchorEl(event.currentTarget);
	};

	const closeUserMenu = () => {
		setMenuAnchorEl(null);
	};

	const goTo = (path: string) => {
		closeUserMenu();
		router.push(path);
	};

	const handleLogout = async () => {
		closeUserMenu();
		await supabase.auth.signOut();
		router.push('/landing');
		router.refresh();
	};

	return (
			<Sheet
				sx={{
					width: collapsed ? SIDEMENU_WIDTH_COLLAPSED : SIDEMENU_WIDTH_EXPANDED,
					height: '100vh',
					borderRight: '1px solid rgba(255,255,255,0.24)',
					display: { xs: 'none', md: 'grid' },
					gridTemplateRows: `${TOP_ROW_HEIGHT}px 1fr ${PROFILE_ROW_HEIGHT}px`,
					px: `${SIDEMENU_SIDE_PADDING}px`,
					py: `${SIDEMENU_SIDE_PADDING}px`,
					position: 'fixed',
					top: 0,
					left: 0,
					zIndex: 1200,
					bgcolor: 'transparent',
				transition: `width ${TRANSITION}`,
				overflow: 'auto',
			}}
		>
				<Box
					sx={{
						width: '100%',
						height: `${TOP_ROW_HEIGHT}px`,
						display: 'flex',
						alignItems: 'center',
						justifyContent: collapsed ? 'center' : 'flex-start',
						position: 'relative',
					}}
				>
					<Box
					onClick={() => {
						if (collapsed) setCollapsed(false);
					}}
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: collapsed ? 'center' : 'flex-start',
							gap: collapsed ? 0 : 1,
							width: collapsed ? `${NAV_ITEM_SIZE}px` : 'auto',
							height: '100%',
							cursor: collapsed ? 'pointer' : 'default',
							transition: `width ${TRANSITION}, gap ${TRANSITION}`,
					}}
				>
					<Logo
						width={collapsed ? LOGO_SIZE_COLLAPSED : LOGO_SIZE_EXPANDED}
						height={collapsed ? LOGO_SIZE_COLLAPSED : LOGO_SIZE_EXPANDED}
					/>
					<Typography
						level="h3"
						sx={{
							fontFamily: "'Poppins', Poppins, sans-serif",
							fontWeight: 700,
							letterSpacing: '0.5px',
							color: '#fff',
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							maxWidth: collapsed ? 0 : 160,
							opacity: collapsed ? 0 : 1,
							transform: collapsed ? 'translateX(-8px)' : 'translateX(0)',
							transition: `max-width 0.28s ${EASE}, opacity 0.2s ease, transform 0.28s ${EASE}`,
						}}
					>
						KRONA
					</Typography>
				</Box>

					<IconButton
						variant="plain"
						color="neutral"
						onClick={() => setCollapsed((v) => !v)}
						sx={{
							position: 'absolute',
							right: 0,
							width: collapsed ? 0 : 40,
							height: collapsed ? 0 : 40,
						minWidth: 0,
						minHeight: 0,
						p: 0,
						opacity: collapsed ? 0 : 1,
						overflow: 'hidden',
						pointerEvents: collapsed ? 'none' : 'auto',
						color: '#fff',
						transition: `width ${TRANSITION}, height ${TRANSITION}, opacity 0.18s ease`,
					}}
				>
					<ChevronLeft size={20} />
				</IconButton>
			</Box>

				<Box
					sx={{
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'flex-start',
						minHeight: 0,
						overflow: 'hidden',
						position: 'relative',
						width: '100%',
					}}
				>
					<List
						sx={{
							position: 'absolute',
							top: '50%',
							left: 0,
							right: 0,
							transform: 'translateY(-50%)',
							gap: '12px',
							width: '100%',
							maxWidth: '100%',
						px: 0,
						py: 0,
						alignItems: 'stretch',
						'--List-decorator-size': '20px',
						'--ListItem-paddingY': 0,
						'--ListItem-paddingX': 0,
					}}
				>
					{navItems.map(({ path, icon, label }) => {
						const isActive = pathname === path;
						return (
								<ListItem
									key={path}
									sx={{
										width: '100%',
										display: 'flex',
										justifyContent: 'center',
										px: 0,
									}}
								>
								<ListItemButton
									onClick={() => router.push(path)}
									selected={isActive}
									sx={{
										width: collapsed ? `${NAV_ITEM_SIZE}px` : '100%',
										minWidth: collapsed ? `${NAV_ITEM_SIZE}px` : '100%',
										maxWidth: collapsed ? `${NAV_ITEM_SIZE}px` : '100%',
										height: `${NAV_ITEM_SIZE}px`,
										minHeight: `${NAV_ITEM_SIZE}px`,
										maxHeight: `${NAV_ITEM_SIZE}px`,
										borderRadius: collapsed ? '999px' : '40px',
										border: 'none',
										outline: 'none',
										overflow: 'hidden',
										backgroundClip: 'padding-box',
										background: isActive
											? 'var(--krona-accent-gradient)'
											: 'transparent',
										boxShadow: isActive ? 'var(--krona-accent-shadow)' : 'none',
										'&::before': {
											display: 'none',
										},
										'&:hover': {
											background: 'var(--krona-accent-gradient-hover)',
											boxShadow: 'var(--krona-accent-shadow)',
										},
										justifyContent: collapsed ? 'center' : 'flex-start',
										alignItems: 'center',
										gap: collapsed ? 0 : '10px',
										px: collapsed ? 0 : '14px',
										transition: `width ${TRANSITION}, min-width ${TRANSITION}, max-width ${TRANSITION}, border-radius ${TRANSITION}, padding ${TRANSITION}, gap ${TRANSITION}, background 0.25s cubic-bezier(.4,0,.2,1), box-shadow 0.25s cubic-bezier(.4,0,.2,1)`,
									}}
								>
									<ListItemDecorator
										sx={{
											minWidth: 20,
											width: 20,
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											mr: collapsed ? 0 : '2px',
											transition: `margin ${TRANSITION}`,
										}}
									>
										{React.cloneElement(icon, {
											color: '#ffffff',
											style: {
												opacity: isActive ? 1 : 0.72,
												transition: 'opacity 0.25s cubic-bezier(.4,0,.2,1)',
											},
										})}
									</ListItemDecorator>
									<ListItemContent
										sx={{
											overflow: 'hidden',
											whiteSpace: 'nowrap',
											maxWidth: collapsed ? 0 : NAV_TEXT_MAX_WIDTH,
											opacity: collapsed ? 0 : 1,
											flex: collapsed ? '0 0 0px' : '1 1 auto',
											transform: collapsed ? 'translateX(-6px)' : 'translateX(0)',
											pointerEvents: collapsed ? 'none' : 'auto',
											transition: `max-width 0.3s ${EASE}, opacity 0.22s ease, transform 0.3s ${EASE}`,
										}}
									>
										<Typography
											level="title-md"
											sx={{
												color: '#fff',
												fontFamily: "'Poppins', Poppins, sans-serif",
												fontSize: '18px',
												fontWeight: 600,
												lineHeight: 1.4,
												whiteSpace: 'nowrap',
											}}
										>
											{label}
										</Typography>
									</ListItemContent>
								</ListItemButton>
							</ListItem>
						);
					})}
				</List>
			</Box>

				<Box
					sx={{
						width: '100%',
						height: `${PROFILE_ROW_HEIGHT}px`,
						display: 'flex',
						alignItems: 'center',
						justifyContent: collapsed ? 'center' : 'flex-start',
						gap: collapsed ? 0 : 1.5,
						transition: `gap ${TRANSITION}`,
					}}
				>
					<Avatar
					onClick={openUserMenu}
						size="lg"
						sx={{
							width: AVATAR_SIZE,
							height: AVATAR_SIZE,
							minWidth: AVATAR_SIZE,
							minHeight: AVATAR_SIZE,
							maxWidth: AVATAR_SIZE,
							maxHeight: AVATAR_SIZE,
							cursor: 'pointer',
						}}
					src="https://randomuser.me/api/portraits/men/32.jpg"
					alt="User"
				/>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						minWidth: 0,
						flex: collapsed ? '0 0 0px' : '1 1 auto',
						maxWidth: collapsed ? 0 : 220,
						opacity: collapsed ? 0 : 1,
						transform: collapsed ? 'translateX(-8px)' : 'translateX(0)',
						overflow: 'hidden',
						pointerEvents: collapsed ? 'none' : 'auto',
						transition: `max-width 0.3s ${EASE}, opacity 0.2s ease, transform 0.3s ${EASE}`,
					}}
				>
					<Typography
						onClick={openUserMenu}
						level="title-md"
						sx={{
							flex: 1,
							fontFamily: "'Poppins', Poppins, sans-serif",
							fontSize: '18px',
							fontWeight: 600,
							lineHeight: 1.4,
							color: '#fff',
							cursor: 'pointer',
							whiteSpace: 'nowrap',
						}}
					>
						Ismail
					</Typography>
					<IconButton
						variant="plain"
						color="neutral"
						onClick={openUserMenu}
						sx={{
							width: 40,
							height: 40,
							minWidth: 40,
							minHeight: 40,
							maxWidth: 40,
							maxHeight: 40,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							color: '#fff',
						}}
					>
						<Settings size={20} />
					</IconButton>
				</Box>
			</Box>

			<Menu
				anchorEl={menuAnchorEl}
				open={userMenuOpen}
				onClose={closeUserMenu}
				placement="top-start"
				sx={{
					minWidth: 260,
					background: 'rgba(8, 14, 24, 0.95)',
					border: '1px solid rgba(255,255,255,0.16)',
					color: '#fff',
					backdropFilter: 'blur(10px)',
				}}
			>
				<MenuItem onClick={() => goTo('/profile')}>
					<User size={16} style={{ marginRight: 8 }} />
					Profile
				</MenuItem>
				<MenuItem onClick={() => goTo('/settings')}>
					<Settings size={16} style={{ marginRight: 8 }} />
					Settings
				</MenuItem>
				<MenuItem onClick={() => goTo('/help')}>
					<CircleHelp size={16} style={{ marginRight: 8 }} />
					Help
				</MenuItem>
				<Divider />
				<MenuItem color="danger" onClick={handleLogout}>
					<LogOut size={16} style={{ marginRight: 8 }} />
					Logout
				</MenuItem>
			</Menu>
		</Sheet>
	);
}
