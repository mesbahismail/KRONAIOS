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

// Persist collapsed state in localStorage
function usePersistentCollapsedState(
	key = 'sidemenu-collapsed',
	initial = true, // default to collapsed to avoid blocking content during nav
) {
	// Initialize from localStorage on first client render to prevent post-mount flips
	const [collapsed, setCollapsed] = React.useState<boolean>(() => {
		if (typeof window === 'undefined') return initial;
		try {
			const stored = window.localStorage.getItem(key);
			return stored !== null ? stored === 'true' : initial;
		} catch {
			return initial;
		}
	});

	// Persist on change
	React.useEffect(() => {
		try {
			window.localStorage.setItem(key, collapsed ? 'true' : 'false');
		} catch {}
	}, [collapsed, key]);

	return [collapsed, setCollapsed] as const;
}

export default function Sidemenu() {
	const router = useRouter();
	const pathname = usePathname();
	const supabase = createClient();

	// Use persistent collapsed state
	const [collapsed, setCollapsed] = usePersistentCollapsedState();
	const [menuAnchorEl, setMenuAnchorEl] = React.useState<HTMLElement | null>(
		null,
	);
	const userMenuOpen = Boolean(menuAnchorEl);

	// Navigation items
	const navItems = [
		{ path: '/timer', icon: <Clock size={24} />, label: 'Timer' },
		{ path: '/projects', icon: <Folder size={24} />, label: 'Projects' },
		{ path: '/boost', icon: <Zap size={24} />, label: 'Boost' },
		{
			path: '/performance',
			icon: <BarChart3 size={24} />,
			label: 'Performance',
		},
		{ path: '/routine', icon: <Calendar size={24} />, label: 'Routine' },
		{ path: '/invoices', icon: <FileCheck size={24} />, label: 'Invoices' },
		{ path: '/finances', icon: <DollarSign size={24} />, label: 'Finances' },
		{ path: '/reminders', icon: <Bell size={24} />, label: 'Reminders' },
	];

	// Keep a CSS variable in sync with the current sidebar width so pages can offset content
	React.useLayoutEffect(() => {
		const setVar = () => {
			const isDesktop =
				typeof window !== 'undefined' ? window.innerWidth >= 900 : true; // ~md breakpoint
			const width = isDesktop ? (collapsed ? 86 : 304) : 0;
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
				width: collapsed ? 86 : 304,
				height: '100vh',
				borderRight: '1px solid rgba(255,255,255,0.24)',
				display: { xs: 'none', md: 'flex' }, // show on tablet/web, hide on mobile
				flexDirection: 'column',
				pb: '24px',
				position: 'fixed',
				top: 0,
				left: 0,
				zIndex: 1200,
				bgcolor: 'transparent',
				transition: 'width 0.25s cubic-bezier(.4,0,.2,1)',
				overflow: 'auto',
			}}
		>
			{/* Header */}
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					height: '72px',
					width: '100%',
					px: '20px',
					boxSizing: 'border-box',
					position: 'relative',
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1,
						cursor: collapsed ? 'pointer' : 'default',
						height: '100%',
					}}
					onClick={() => {
						if (collapsed) setCollapsed(false);
					}}
				>
					<Logo />
					{!collapsed && (
						<Typography
							level="h3"
							sx={{
								fontFamily: "'Poppins', Poppins, sans-serif",
								fontWeight: 700,
								letterSpacing: '0.5px',
								color: '#fff', // <-- Added white color
							}}
						>
							KRONA
						</Typography>
					)}
				</Box>

				{/* Collapse button (hide in collapsed mode) */}
				{!collapsed && (
					<IconButton
						variant="plain"
						color="neutral"
						onClick={() => setCollapsed((v) => !v)}
						sx={{
							ml: 1,
							transition: 'transform 0.2s',
							height: '40px',
							width: '40px',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							color: '#fff', // <-- Added white color
						}}
					>
						<ChevronLeft size={24} />
					</IconButton>
				)}
			</Box>

			{/* Centered Navigation List */}
			<Box
				sx={{
					flex: 1,
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					minHeight: 0,
				}}
			>
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						height: '100%',
						justifyContent: 'center',
					}}
				>
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
							height: 'auto',
							my: 'auto',
						}}
					>
						<List
							sx={{
								gap: '12px',
								'--List-decorator-size': '24px',
								'--ListItem-paddingY': '16px',
								'--ListItem-paddingX': collapsed ? '16px' : '20px',
								width: collapsed ? '56px' : '264px',
								alignItems: 'center',
								px: 0,
								...(collapsed && {
									justifyContent: 'center',
									mx: 'auto',
								}),
							}}
						>
							{navItems.map(({ path, icon, label }) => {
								const isActive = pathname === path;
								return (
									<ListItem
										key={path}
										sx={{
											width: '100%',
											px: '20px',
											display: 'flex',
											justifyContent: collapsed ? 'center' : 'flex-start',
											...(collapsed && {
												width: '56px',
												minWidth: '56px',
												maxWidth: '56px',
												px: 0,
											}),
										}}
									>
										<ListItemButton
											onClick={() => router.push(path)}
											selected={isActive}
											sx={{
												width: '100%',
												borderRadius: '40px',
												transition:
													'background 0.25s cubic-bezier(.4,0,.2,1), box-shadow 0.25s cubic-bezier(.4,0,.2,1)',
												boxShadow: 'none',
												background: isActive
													? 'var(--krona-accent-gradient)'
													: 'transparent',
												'&:hover': {
													background: 'rgba(255,255,255,0.24) !important',
												},
												justifyContent: collapsed ? 'center' : 'flex-start',
												px: collapsed ? 0 : undefined,
												...(collapsed && {
													height: '56px',
													minHeight: '56px',
													maxHeight: '56px',
													width: '56px',
													minWidth: '56px',
													maxWidth: '56px',
												}),
											}}
										>
											<ListItemDecorator
												sx={{
													minWidth: 32,
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
													mr: !collapsed ? '8px' : 0,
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
											{!collapsed && (
												<ListItemContent>
													<Typography
														level="title-md"
														sx={{
															color: '#fff', // <-- Changed to white always
															transition: 'color 0.25s cubic-bezier(.4,0,.2,1)',
															fontFamily: "'Poppins', Poppins, sans-serif",
															fontSize: '18px',
															fontWeight: 600,
															lineHeight: 1.4,
														}}
													>
														{label}
													</Typography>
												</ListItemContent>
											)}
										</ListItemButton>
									</ListItem>
								);
							})}
						</List>
					</Box>
				</Box>
			</Box>

			{/* User Profile */}
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 1.5,
					pl: '20px',
					pr: '20px',
					mt: 'auto',
					justifyContent: collapsed ? 'center' : 'flex-start',
					height: '56px',
				}}
			>
				<Avatar
					onClick={openUserMenu}
					size="lg"
					sx={{
						width: 56,
						height: 56,
						minWidth: 56,
						minHeight: 56,
						maxWidth: 56,
						maxHeight: 56,
						cursor: 'pointer',
					}}
					src="https://randomuser.me/api/portraits/men/32.jpg"
					alt="User"
				/>
				{!collapsed && (
					<Typography
						onClick={openUserMenu}
						level="title-md"
						sx={{
							flex: 1,
							fontFamily: "'Poppins', Poppins, sans-serif",
							fontSize: '18px',
							fontWeight: 600,
							lineHeight: 1.4,
							color: '#fff', // <-- Added white color
							cursor: 'pointer',
						}}
					>
						Ismail
					</Typography>
				)}
				{!collapsed && (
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
							color: '#fff', // <-- Added white color
						}}
					>
						<Settings size={24} />
					</IconButton>
				)}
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
